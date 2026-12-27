/**
 * @fileoverview Hook that syncs the signed-in customer account and loads its
 * saved checkout contact/venue profiles from Firestore.
 */
import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import type { User } from "firebase/auth";
import { db } from "../../../lib/firebase";
import { saveLocalCustomerPrefs } from "../../../lib/spiceAndPrefs";
import { syncCustomerAccount } from "../../../lib/syncCustomer";
import type { Customer, CustomerProfile } from "../../../types/customer";

/** Internal hook state tagged with the owning Firebase `uid`. */
interface CheckoutProfilesState {
  uid: string | null;
  customerId: string | null;
  savedProfiles: CustomerProfile[];
  defaultProfile: CustomerProfile | null;
  preferredSpiceLevel: string;
}

/**
 * Loads the Firestore customer document ID, saved profiles, resolved default
 * profile, and saved spice preference for the given Firebase user.
 *
 * State is tagged with `uid` so stale data from a previous account is never
 * exposed while a new user's profiles are still loading.
 */
export function useCheckoutProfiles(user: User | null) {
  const [state, setState] = useState<CheckoutProfilesState>({
    uid: null,
    customerId: null,
    savedProfiles: [],
    defaultProfile: null,
    preferredSpiceLevel: "",
  });

  useEffect(() => {
    if (!user) return;
    // Guards async Firestore calls from updating state after unmount or user change.
    let active = true;
    const currentUid = user.uid;

    const loadCustomer = async () => {
      try {
        const id = await syncCustomerAccount(user);
        if (!active) return;

        const snap = await getDoc(doc(db, "customers", id));
        if (!active) return;

        if (!snap.exists()) {
          setState({
            uid: currentUid,
            customerId: id,
            savedProfiles: [],
            defaultProfile: null,
            preferredSpiceLevel: "",
          });
          return;
        }

        const data = snap.data() as Omit<Customer, "id">;
        // Synthesize a default profile from top-level customer fields for legacy docs.
        const existingProfiles: CustomerProfile[] =
          data.profiles && data.profiles.length > 0
            ? data.profiles
            : [
                {
                  id: "default",
                  label: "Default (Account)",
                  name: data.name || user.displayName || "",
                  email: data.email || user.email || "",
                  phone: data.phone || "",
                  address: data.address || "",
                  isDefault: true,
                },
              ];

        const loadedDietaryTags = Array.isArray(data.preferredDietaryTags)
          ? data.preferredDietaryTags
          : [];
        const loadedSpiceLevel =
          typeof data.preferredSpiceLevel === "string"
            ? data.preferredSpiceLevel
            : "";
        saveLocalCustomerPrefs({
          dietaryTags: loadedDietaryTags,
          spiceLevel: loadedSpiceLevel,
        });

        setState({
          uid: currentUid,
          customerId: id,
          savedProfiles: existingProfiles,
          defaultProfile:
            existingProfiles.find((p) => p.isDefault) ||
            existingProfiles[0] ||
            null,
          preferredSpiceLevel: loadedSpiceLevel,
        });
      } catch (err) {
        console.error("Failed to load customer profiles:", err);
        if (active) {
          setState({
            uid: currentUid,
            customerId: null,
            savedProfiles: [],
            defaultProfile: null,
            preferredSpiceLevel: "",
          });
        }
      }
    };

    loadCustomer();
    return () => {
      active = false;
    };
  }, [user]);

  // Hide stale profiles from a previous user until state catches up to `user.uid`.
  const isCurrentUser = Boolean(user && state.uid === user.uid);
  return {
    customerId: isCurrentUser ? state.customerId : null,
    savedProfiles: isCurrentUser ? state.savedProfiles : [],
    defaultProfile: isCurrentUser ? state.defaultProfile : null,
    preferredSpiceLevel: isCurrentUser ? state.preferredSpiceLevel : "",
  };
}
