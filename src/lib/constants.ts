/**
 * Application-wide access-control constants and helpers.
 * Mirrors the admin email check enforced by Firestore security rules.
 */

/** Email address granted full administrator privileges (configured via `.env.local`). */
export const ADMIN_EMAIL = (import.meta.env.VITE_ADMIN_EMAIL || "").trim();

/** Performs a case-insensitive check to determine whether an email belongs to the admin. */
export const isAdminEmail = (email?: string | null): boolean =>
  Boolean(ADMIN_EMAIL) &&
  (email || "").trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();
