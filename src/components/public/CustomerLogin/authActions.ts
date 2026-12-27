/**
 * @fileoverview Firebase Authentication actions for customer sign-up and
 * sign-in, enforcing admin-account separation and Firestore customer syncing.
 */
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";
import { isAdminEmail } from "../../../lib/constants";
import { auth } from "../../../lib/firebase";
import { syncCustomerAccount } from "../../../lib/syncCustomer";

/**
 * Registers a new customer account, updates the Firebase display name, and
 * ensures a corresponding Firestore customer document exists.
 *
 * Blocks admin email addresses from using the customer sign-up flow.
 *
 * @returns A user-facing error message when rejected, or `null` on success.
 */
export async function signUpCustomer(params: {
  name: string;
  phone: string;
  email: string;
  password: string;
}): Promise<string | null> {
  const normalizedEmail = params.email.trim().toLowerCase();
  // Prevent admin emails from entering or registering via the customer portal.
  if (isAdminEmail(normalizedEmail)) {
    return "Please use the admin portal to sign in with this account.";
  }

  const cred = await createUserWithEmailAndPassword(
    auth,
    normalizedEmail,
    params.password,
  );

  const trimmedName = params.name.trim();
  if (trimmedName) {
    await updateProfile(cred.user, { displayName: trimmedName });
  }

  await syncCustomerAccount(cred.user, {
    name: trimmedName || normalizedEmail.split("@")[0],
    phone: params.phone.trim() || undefined,
  });

  return null;
}

/**
 * Signs in an existing customer with email/password and syncs their Firestore
 * customer document.
 *
 * Blocks admin emails both before authentication and immediately afterward
 * (signing out the session) so admins cannot enter the customer portal.
 *
 * @returns A user-facing error message when rejected, or `null` on success.
 */
export async function signInCustomer(params: {
  email: string;
  password: string;
}): Promise<string | null> {
  const normalizedEmail = params.email.trim().toLowerCase();
  if (isAdminEmail(normalizedEmail)) {
    return "Please use the admin portal to sign in with this account.";
  }

  const cred = await signInWithEmailAndPassword(
    auth,
    normalizedEmail,
    params.password,
  );

  // Double-check the canonical email returned by Firebase Auth and revoke the session if admin.
  if (isAdminEmail(cred.user.email)) {
    await signOut(auth);
    return "Please use the admin portal to sign in with this account.";
  }

  await syncCustomerAccount(cred.user, {
    name: cred.user.displayName || undefined,
  });

  return null;
}
