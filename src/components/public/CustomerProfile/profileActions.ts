/**
 * @fileoverview Atomic Firestore transaction helpers for managing a customer's
 * saved contact/venue profiles (create, edit, set default, delete).
 *
 * Uses `runTransaction` so concurrent edits (e.g., multiple tabs or admin + customer)
 * read the latest document state and never silently overwrite each other.
 */
import { doc, runTransaction } from "firebase/firestore";
import type { User } from "firebase/auth";
import { syncPrimaryAddress } from "../../../lib/customerAddresses";
import { db } from "../../../lib/firebase";
import type { Customer, CustomerProfile } from "../../../types/customer";

/** Editable fields collected when creating or updating a saved profile. */
export interface ProfileFormInput {
  label: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  isDefault: boolean;
}

/** Synthesizes the fallback profile list when a legacy customer doc has no `profiles` array. */
const readProfilesOrFallback = (
  data: Omit<Customer, "id">,
  user: User,
): CustomerProfile[] => {
  if (data.profiles && data.profiles.length > 0) {
    return data.profiles;
  }
  return [
    {
      id: "default",
      label: "Default (Account)",
      name: data.name || user.displayName || "Customer",
      email: data.email || user.email || "",
      phone: data.phone || "",
      address: data.address || "",
      isDefault: true,
    },
  ];
};

/** Builds top-level customer fields (and synced primary address) for the active default profile. */
const buildMirrorFields = (
  data: Omit<Customer, "id">,
  profile: CustomerProfile,
  user: User,
) => ({
  name: profile.name,
  email: profile.email || user.email || "",
  phone: profile.phone,
  address: profile.address,
  addresses: syncPrimaryAddress(data.addresses, profile.address, profile.label),
});

/**
 * Atomically appends a new saved name/venue/address profile to the customer doc.
 * Mirrors top-level fields and `addresses` when marked as default.
 */
export async function addCustomerProfile(
  customerId: string,
  user: User,
  _profiles: CustomerProfile[],
  input: ProfileFormInput,
): Promise<CustomerProfile[]> {
  const customerRef = doc(db, "customers", customerId);

  return runTransaction(db, async (tx) => {
    const snap = await tx.get(customerRef);
    if (!snap.exists()) {
      throw new Error("Customer record not found.");
    }
    const data = snap.data() as Omit<Customer, "id">;
    const currentProfiles = readProfilesOrFallback(data, user);

    const shouldBeDefault = input.isDefault || currentProfiles.length === 0;
    const newProfile: CustomerProfile = {
      id: `prof_${Date.now()}`,
      label: input.label.trim() || input.name.trim(),
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone.trim(),
      address: input.address.trim(),
      isDefault: shouldBeDefault,
    };

    const baseProfiles = shouldBeDefault
      ? currentProfiles.map((p) => ({ ...p, isDefault: false }))
      : [...currentProfiles];
    const nextProfiles = [...baseProfiles, newProfile];

    tx.update(customerRef, {
      profiles: nextProfiles,
      ...(shouldBeDefault ? buildMirrorFields(data, newProfile, user) : {}),
    });

    return nextProfiles;
  });
}

/**
 * Atomically updates an existing saved profile in Firestore.
 * Keeps top-level customer fields and `addresses` synced when updating/promoting default.
 */
export async function updateCustomerProfile(
  customerId: string,
  user: User,
  _profiles: CustomerProfile[],
  profileId: string,
  input: ProfileFormInput,
): Promise<CustomerProfile[]> {
  const customerRef = doc(db, "customers", customerId);

  return runTransaction(db, async (tx) => {
    const snap = await tx.get(customerRef);
    if (!snap.exists()) {
      throw new Error("Customer record not found.");
    }
    const data = snap.data() as Omit<Customer, "id">;
    const currentProfiles = readProfilesOrFallback(data, user);
    const existing = currentProfiles.find((p) => p.id === profileId);
    if (!existing) return currentProfiles;

    // Prevent accidentally unsetting the only default profile.
    const shouldBeDefault = Boolean(existing.isDefault) || input.isDefault;

    const updatedProfile: CustomerProfile = {
      ...existing,
      label: input.label.trim() || input.name.trim(),
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone.trim(),
      address: input.address.trim(),
      isDefault: shouldBeDefault,
    };

    const nextProfiles = currentProfiles.map((p) => {
      if (p.id === profileId) return updatedProfile;
      return shouldBeDefault ? { ...p, isDefault: false } : p;
    });

    tx.update(customerRef, {
      profiles: nextProfiles,
      ...(shouldBeDefault
        ? buildMirrorFields(data, updatedProfile, user)
        : {}),
    });

    return nextProfiles;
  });
}

/**
 * Atomically promotes the specified profile to default and mirrors its fields
 * onto top-level customer fields and `addresses`.
 */
export async function setDefaultCustomerProfile(
  customerId: string,
  user: User,
  _profiles: CustomerProfile[],
  profileId: string,
): Promise<CustomerProfile[]> {
  const customerRef = doc(db, "customers", customerId);

  return runTransaction(db, async (tx) => {
    const snap = await tx.get(customerRef);
    if (!snap.exists()) {
      throw new Error("Customer record not found.");
    }
    const data = snap.data() as Omit<Customer, "id">;
    const currentProfiles = readProfilesOrFallback(data, user);

    if (!currentProfiles.some((p) => p.id === profileId)) {
      return currentProfiles;
    }

    const nextProfiles = currentProfiles.map((p) => ({
      ...p,
      isDefault: p.id === profileId,
    }));
    const chosen = nextProfiles.find((p) => p.id === profileId)!;

    tx.update(customerRef, {
      profiles: nextProfiles,
      ...buildMirrorFields(data, chosen, user),
    });

    return nextProfiles;
  });
}

/**
 * Atomically removes a non-default profile from Firestore.
 * Re-checks default status inside the transaction so a concurrently promoted
 * default profile can never be deleted.
 */
export async function deleteCustomerProfile(
  customerId: string,
  profiles: CustomerProfile[],
  profileId: string,
): Promise<CustomerProfile[] | null> {
  const target = profiles.find((p) => p.id === profileId);
  if (!target || target.isDefault) {
    alert("You cannot delete your default profile.");
    return null;
  }
  if (!confirm(`Remove saved profile "${target.label}"?`)) return null;

  const customerRef = doc(db, "customers", customerId);

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(customerRef);
      if (!snap.exists()) {
        throw new Error("Customer record not found.");
      }
      const data = snap.data() as Omit<Customer, "id">;
      const currentProfiles = data.profiles || [];
      const latestTarget = currentProfiles.find((p) => p.id === profileId);

      if (!latestTarget) return currentProfiles;
      if (latestTarget.isDefault) {
        throw new Error("CANNOT_DELETE_DEFAULT");
      }

      const nextProfiles = currentProfiles.filter((p) => p.id !== profileId);
      tx.update(customerRef, { profiles: nextProfiles });
      return nextProfiles;
    });
  } catch (err) {
    if (err instanceof Error && err.message === "CANNOT_DELETE_DEFAULT") {
      alert("You cannot delete your default profile.");
      return null;
    }
    throw err;
  }
}
