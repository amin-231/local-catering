/**
 * Synchronizes a signed-in Firebase Auth user with their Firestore `customers` document.
 * Handles first-time creation, atomic linking of pre-existing admin-created records by email,
 * and ensuring a default checkout profile exists.
 */
import {
  addDoc,
  collection,
  doc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from "firebase/firestore";
import type { User } from "firebase/auth";
import { db } from "./firebase";
import type { Customer, CustomerProfile } from "../types/customer";

interface SyncOptions {
  name?: string;
  phone?: string;
  address?: string;
}

// Deduplicates concurrent sync calls per uid (e.g., React StrictMode double-mounts).
const inFlightSyncByUid = new Map<string, Promise<string>>();

/** Runs the lookup/link/create sequence against Firestore and returns the customer doc ID. */
async function performSync(user: User, options: SyncOptions): Promise<string> {
  // Emails are stored lowercase so Firestore's exact `where("email", "==", ...)` rule matches.
  const email = (user.email || "").trim().toLowerCase();
  const displayName =
    options.name?.trim() ||
    user.displayName?.trim() ||
    email.split("@")[0] ||
    "Customer";
  const phone = options.phone?.trim() || "";
  const address = options.address?.trim() || "";

  const customersRef = collection(db, "customers");

  // Only fills empty top-level fields and initializes `profiles` if missing so admin edits aren't overwritten.
  const buildBackfillUpdates = (data: Omit<Customer, "id">) => {
    const updates: Record<string, unknown> = {};

    if (!data.name && displayName) updates.name = displayName;
    if (!data.email && email) updates.email = email;
    if (!data.phone && phone) updates.phone = phone;
    if (!data.address && address) updates.address = address;

    if (!data.profiles || data.profiles.length === 0) {
      const defaultProfile: CustomerProfile = {
        id: "default",
        label: "Default (Account)",
        name: data.name || displayName,
        email: data.email || email,
        phone: data.phone || phone,
        address: data.address || address,
        isDefault: true,
      };
      updates.profiles = [defaultProfile];
    }

    return updates;
  };

  // 1. Check if already linked by Firebase Auth UID (backfill atomically via transaction).
  const byUidSnap = await getDocs(
    query(customersRef, where("uid", "==", user.uid)),
  );

  if (!byUidSnap.empty) {
    const existingRef = doc(db, "customers", byUidSnap.docs[0].id);
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(existingRef);
      if (!snap.exists()) return;
      const updates = buildBackfillUpdates(snap.data() as Omit<Customer, "id">);
      if (Object.keys(updates).length > 0) {
        tx.update(existingRef, updates);
      }
    });

    return existingRef.id;
  }

  // 2. Check if an admin pre-created an unlinked record with this email and link it atomically.
  if (email) {
    const byEmailSnap = await getDocs(
      query(customersRef, where("email", "==", email)),
    );
    if (!byEmailSnap.empty) {
      const existingRef = doc(db, "customers", byEmailSnap.docs[0].id);
      const linked = await runTransaction(db, async (tx) => {
        const snap = await tx.get(existingRef);
        if (!snap.exists()) return false;
        const data = snap.data() as Omit<Customer, "id">;
        // Only link if still unlinked (prevents racing signups from overwriting another UID).
        if (data.uid && data.uid !== user.uid) return false;

        tx.update(existingRef, {
          uid: user.uid,
          ...buildBackfillUpdates(data),
        });
        return true;
      });

      if (linked) return existingRef.id;
    }
  }

  // 3. Create a brand new customer document seeded with a default checkout profile.
  const defaultProfile: CustomerProfile = {
    id: "default",
    label: "Default (Account)",
    name: displayName,
    email,
    phone,
    address,
    isDefault: true,
  };

  const docRef = await addDoc(customersRef, {
    uid: user.uid,
    name: displayName,
    email,
    phone,
    address,
    addresses: address ? [{ id: "default", label: "Primary", address }] : [],
    profiles: [defaultProfile],
    createdAt: serverTimestamp(),
  });

  return docRef.id;
}

/**
 * Ensures the given Auth user has a corresponding `customers` document and returns its ID.
 * Concurrent calls for the same UID share one in-flight promise to avoid duplicate records.
 */
export function syncCustomerAccount(
  user: User,
  options: SyncOptions = {},
): Promise<string> {
  const existingPromise = inFlightSyncByUid.get(user.uid);
  if (existingPromise) {
    return existingPromise;
  }

  const promise = performSync(user, options).finally(() => {
    inFlightSyncByUid.delete(user.uid);
  });

  inFlightSyncByUid.set(user.uid, promise);
  return promise;
}
