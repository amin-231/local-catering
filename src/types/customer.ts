/**
 * Shared TypeScript types for customer records, saved delivery addresses, and checkout profiles.
 */

/** A labeled street/venue address stored on a customer record. */
export interface CustomerAddress {
  id: string;
  label: string;
  address: string;
}

/**
 * Reusable contact and venue preset selected during public checkout
 * (e.g., personal home, office lunch, or a specific event venue).
 */
export interface CustomerProfile {
  id: string;
  label: string; // e.g., "Default", "Home", "Office", "Wedding Venue"
  name: string; // Contact name printed on the order/invoice
  email?: string; // Optional contact email for this preset
  phone: string; // Contact phone number
  address: string; // Street address / venue address
  isDefault?: boolean;
}

/** Firestore customer document model stored in the `customers` collection. */
export interface Customer {
  id: string;
  /** Firebase Auth UID once linked to an online customer account. */
  uid?: string;
  name: string;
  email?: string;
  phone: string;
  /** Legacy single-address field retained for backwards compatibility. */
  address?: string;
  /** Admin-managed list of saved delivery addresses. */
  addresses?: CustomerAddress[];
  /** Customer-managed checkout presets (name, phone, email, address). */
  profiles?: CustomerProfile[];
  /** Saved dietary preferences (e.g., Vegan, Gluten-Free) used to filter the menu. */
  preferredDietaryTags?: string[];
  /** Saved default spice/hotness preference (e.g., Mild, Medium, Hot). */
  preferredSpiceLevel?: string;
  notes?: string;
  createdAt?: unknown;
}
