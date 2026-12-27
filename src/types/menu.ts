/**
 * Shared TypeScript types for menu categories, dishes, and graduated bulk pricing tiers.
 */

/** Quantity-based unit price tier applied progressively above `minQty`. */
export interface PriceTier {
  minQty: number;
  unitPrice: number;
}

/** Firestore menu category document model stored in the `categories` collection. */
export interface Category {
  id: string;
  name: string;
  /** Ascending sort position used to order categories on both admin and public menus. */
  displayOrder: number;
}

/** Reusable photo stored permanently inside Firestore's `savedImages` collection. */
export interface SavedImage {
  id: string;
  /** Friendly label shown in the admin photo library picker. */
  label: string;
  /** Optional menu category ID (`categories/{docId}`) for organizing photos. */
  categoryId?: string | null;
  /** Permanent compressed JPEG data URL stored directly in Firestore. */
  dataUrl: string;
  sourceType: "upload" | "online" | "url";
  createdAt?: unknown;
}

/**
 * Real homemade dish photo uploaded directly from the owner's camera/device
 * (never copied from the internet) and showcased in the Home page gallery.
 */
export interface RealPhoto {
  id: string;
  /** Short caption displayed beneath the photo in the Home gallery. */
  caption: string;
  /** Optional dish name tag shown in the gallery. */
  dishName?: string;
  /** Permanent compressed JPEG data URL uploaded from device. */
  dataUrl: string;
  createdAt?: unknown;
}

/** Firestore menu item document model stored in the `menuItems` collection. */
export interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  description?: string;
  price?: number;
  priceUnit?: string;
  /** Minimum orderable quantity enforced on add/checkout (defaults to 1 when unset). */
  minQuantity?: number;
  /** Optional maximum orderable quantity enforced in both public and admin builders. */
  maxQuantity?: number;
  priceTiers?: PriceTier[];
  /** Permanent dietary tags baked into the dish (e.g., Vegetarian, Gluten-Free). */
  dietaryTags: string[];
  /** Optional dietary preparations available on request (e.g., Can be made Vegan / Vegan). */
  optionalDietaryTags?: string[];
  /** Optional default spice/hotness level for this dish (customers can still adjust it). */
  defaultSpiceLevel?: string;
  /** Optional highlight badge ("Popular") shown on menu rows. */
  isPopular?: boolean;
  /** Optional advance notice requirement in days (e.g., 3 = "Needs 3 days' notice"). */
  leadTimeDays?: number;
  /** Marks the menu item as a combo/bundle package. */
  isBundle?: boolean;
  /** Marks the item as subject to sales tax (e.g., beverages, rentals, equipment). */
  isTaxable?: boolean;
  /** Optional plain-English list of what's included in a combo package. */
  bundleIncludes?: string;
  /** Optional reference to the selected `savedImages` document ID. */
  imageId?: string;
  /** Permanent compressed data URL copied from the selected `savedImages` entry. */
  imageUrl?: string;
  /** Controls whether the dish is visible on the public menu. */
  isAvailable: boolean;
}
