/**
 * Firestore write helpers (create, update, delete) for customer records
 * managed in CustomersAdmin, keeping top-level fields, `addresses`, and
 * default `profiles` synchronized in both directions.
 */
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { db } from "../../../lib/firebase";
import type {
  Customer,
  CustomerAddress,
  CustomerProfile,
} from "../../../types/customer";
import { cleanAddresses } from "./customerUtils";

/** Raw form values accepted by {@link addCustomer} and {@link updateCustomer}. */
export interface CustomerFormInput {
  name: string;
  phone: string;
  email: string;
  addresses: CustomerAddress[];
  /** Optional updated checkout profiles when edited by an admin. */
  profiles?: CustomerProfile[];
  /** Optional saved dietary preferences (e.g., Vegan, Gluten-Free). */
  preferredDietaryTags?: string[];
  /** Optional saved default spice preference (blank = use each dish's menu default). */
  preferredSpiceLevel?: string;
  notes: string;
}

/** Checks whether another customer document already uses the given normalized email. */
async function confirmUniqueEmail(
  normalizedEmail: string,
  excludeCustomerId?: string,
): Promise<boolean> {
  if (!normalizedEmail) return true;
  const dupSnap = await getDocs(
    query(collection(db, "customers"), where("email", "==", normalizedEmail)),
  );
  const conflict = dupSnap.docs.find((d) => d.id !== excludeCustomerId);
  if (!conflict) return true;

  const existingName = (conflict.data() as { name?: string }).name || "another customer";
  return confirm(
    `A customer named "${existingName}" already uses the email "${normalizedEmail}".\n\nSave anyway? (Duplicate emails can interfere with automatic account linking.)`,
  );
}

/**
 * Adds a new customer document to the `customers` collection after warning on duplicate emails.
 * Normalizes email to lowercase and seeds a matching default checkout profile.
 */
export async function addCustomer(input: CustomerFormInput): Promise<boolean> {
  const normalizedEmail = input.email.trim().toLowerCase();
  if (!(await confirmUniqueEmail(normalizedEmail))) return false;

  const savedAddresses = cleanAddresses(input.addresses);
  const primaryAddress = savedAddresses[0]?.address || "";
  const trimmedName = input.name.trim();
  const trimmedPhone = input.phone.trim();

  await addDoc(collection(db, "customers"), {
    name: trimmedName,
    phone: trimmedPhone,
    email: normalizedEmail,
    addresses: savedAddresses,
    address: primaryAddress,
    profiles: [
      {
        id: "default",
        label: savedAddresses[0]?.label || "Default (Account)",
        name: trimmedName,
        email: normalizedEmail,
        phone: trimmedPhone,
        address: primaryAddress,
        isDefault: true,
      },
    ],
    notes: input.notes.trim(),
    ...(input.preferredDietaryTags && input.preferredDietaryTags.length > 0
      ? { preferredDietaryTags: input.preferredDietaryTags }
      : {}),
    ...(input.preferredSpiceLevel?.trim()
      ? { preferredSpiceLevel: input.preferredSpiceLevel.trim() }
      : {}),
    createdAt: serverTimestamp(),
  });

  return true;
}

/**
 * Updates an existing customer document in Firestore while keeping top-level
 * contact fields, `addresses`, and the default entry in `profiles` synchronized.
 */
export async function updateCustomer(
  id: string,
  input: CustomerFormInput,
  existingProfiles?: CustomerProfile[],
): Promise<boolean> {
  const normalizedEmail = input.email.trim().toLowerCase();
  if (!(await confirmUniqueEmail(normalizedEmail, id))) return false;

  const savedAddresses = cleanAddresses(input.addresses);
  const primaryAddress = savedAddresses[0]?.address || "";
  const trimmedName = input.name.trim();
  const trimmedPhone = input.phone.trim();

  const customerRef = doc(db, "customers", id);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(customerRef);
    if (!snap.exists()) {
      throw new Error("Customer record no longer exists.");
    }
    const latest = snap.data() as Omit<Customer, "id">;
    const sourceProfiles = input.profiles ?? latest.profiles ?? existingProfiles ?? [];
    let nextProfiles: CustomerProfile[];

    if (input.profiles) {
      // Admin edited profiles directly: sanitize and ensure exactly one default exists if non-empty.
      nextProfiles = input.profiles
        .map((p) => ({
          ...p,
          label: p.label.trim() || p.name.trim() || "Profile",
          name: p.name.trim(),
          email: (p.email || "").trim().toLowerCase(),
          phone: p.phone.trim(),
          address: p.address.trim(),
        }))
        .filter(
          (p) =>
            p.name.length > 0 || p.address.length > 0 || p.phone.length > 0,
        );

      if (nextProfiles.length > 0 && !nextProfiles.some((p) => p.isDefault)) {
        nextProfiles[0] = { ...nextProfiles[0], isDefault: true };
      }
    } else if (sourceProfiles.length > 0) {
      // Sync top-level admin edits back into the active default profile.
      const defaultIdx = sourceProfiles.findIndex((p) => p.isDefault);
      const targetIdx = defaultIdx >= 0 ? defaultIdx : 0;
      nextProfiles = sourceProfiles.map((p, idx) =>
        idx === targetIdx
          ? {
              ...p,
              name: trimmedName,
              email: normalizedEmail,
              phone: trimmedPhone,
              address: primaryAddress,
              isDefault: true,
            }
          : p,
      );
    } else {
      nextProfiles = [
        {
          id: "default",
          label: savedAddresses[0]?.label || "Default (Account)",
          name: trimmedName,
          email: normalizedEmail,
          phone: trimmedPhone,
          address: primaryAddress,
          isDefault: true,
        },
      ];
    }

    tx.update(customerRef, {
      name: trimmedName,
      phone: trimmedPhone,
      email: normalizedEmail,
      addresses: savedAddresses,
      address: primaryAddress,
      profiles: nextProfiles,
      notes: input.notes.trim(),
      ...(input.preferredDietaryTags !== undefined
        ? { preferredDietaryTags: input.preferredDietaryTags }
        : {}),
      ...(input.preferredSpiceLevel !== undefined
        ? { preferredSpiceLevel: input.preferredSpiceLevel.trim() }
        : {}),
    });
  });

  return true;
}

/**
 * Deletes a customer document after confirmation, warning clearly when linked
 * orders exist (orders remain in Firestore for accounting, though the deleted
 * customer will lose online access to them under security rules).
 */
export async function deleteCustomer(
  customer: Customer,
  linkedOrderCount = 0,
) {
  const message =
    linkedOrderCount > 0
      ? `Delete customer "${customer.name}"?\n\nThis customer has ${linkedOrderCount} linked ${linkedOrderCount === 1 ? "order" : "orders"}. Their orders will stay in the Orders tab for your records, but the customer will no longer be able to view them online.`
      : `Delete customer "${customer.name}"?`;

  if (!confirm(message)) return;
  await deleteDoc(doc(db, "customers", customer.id));
}
