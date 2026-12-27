/**
 * @fileoverview Hook that loads and manages the signed-in customer's saved
 * contact/venue profiles from Firestore, tagged by `uid` to prevent stale state.
 */
import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import type { User } from "firebase/auth";
import { db } from "../../../lib/firebase";
import { saveLocalCustomerPrefs } from "../../../lib/spiceAndPrefs";
import { syncCustomerAccount } from "../../../lib/syncCustomer";
import type { Customer, CustomerProfile } from "../../../types/customer";

interface ProfileDataState {
  uid: string | null;
  customerId: string | null;
  profiles: CustomerProfile[];
  preferredDietaryTags: string[];
  preferredSpiceLevel: string;
  error: string | null;
}

/**
 * Syncs the authenticated customer document and loads its `profiles` list,
 * synthesizing a default profile for legacy records missing the `profiles` array.
 */
export function useCustomerProfileData(user: User) {
  const [state, setState] = useState<ProfileDataState>({
    uid: null,
    customerId: null,
    profiles: [],
    preferredDietaryTags: [],
    preferredSpiceLevel: "",
    error: null,
  });

  useEffect(() => {
    let active = true;
    const currentUid = user.uid;

    const load = async () => {
      try {
        const cId = await syncCustomerAccount(user);
        if (!active) return;

        const snap = await getDoc(doc(db, "customers", cId));
        if (!active) return;

        let loadedProfiles: CustomerProfile[] = [];
        let loadedDietaryTags: string[] = [];
        let loadedSpiceLevel = "";
        if (snap.exists()) {
          const data = snap.data() as Omit<Customer, "id">;
          loadedProfiles =
            data.profiles && data.profiles.length > 0
              ? data.profiles
              : [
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
          loadedDietaryTags = Array.isArray(data.preferredDietaryTags)
            ? data.preferredDietaryTags
            : [];
          loadedSpiceLevel =
            typeof data.preferredSpiceLevel === "string"
              ? data.preferredSpiceLevel
              : "";
          saveLocalCustomerPrefs({
            dietaryTags: loadedDietaryTags,
            spiceLevel: loadedSpiceLevel,
          });
        }

        setState({
          uid: currentUid,
          customerId: cId,
          profiles: loadedProfiles,
          preferredDietaryTags: loadedDietaryTags,
          preferredSpiceLevel: loadedSpiceLevel,
          error: null,
        });
      } catch (err) {
        console.error("Failed to load customer profiles:", err);
        if (active) {
          setState({
            uid: currentUid,
            customerId: null,
            profiles: [],
            preferredDietaryTags: [],
            preferredSpiceLevel: "",
            error: "Could not load your saved profiles. Please refresh.",
          });
        }
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [user]);

  const setProfiles = (nextProfiles: CustomerProfile[]) => {
    setState((prev) => ({ ...prev, profiles: nextProfiles }));
  };

  const setPreferences = (dietaryTags: string[], spiceLevel: string) => {
    setState((prev) => ({
      ...prev,
      preferredDietaryTags: dietaryTags,
      preferredSpiceLevel: spiceLevel,
    }));
  };

  const isCurrentUser = state.uid === user.uid;
  return {
    customerId: isCurrentUser ? state.customerId : null,
    profiles: isCurrentUser ? state.profiles : [],
    preferredDietaryTags: isCurrentUser ? state.preferredDietaryTags : [],
    preferredSpiceLevel: isCurrentUser ? state.preferredSpiceLevel : "",
    setProfiles,
    setPreferences,
    error: isCurrentUser ? state.error : null,
    loading: !isCurrentUser,
  };
}
