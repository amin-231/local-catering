/**
 * Firestore write helpers (create, update, delete, visibility toggle) for menu
 * categories and menu items managed in MenuAdmin.
 */
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../../../lib/firebase";
import { isSavedInFirebase } from "../../../lib/imageUtils";
import type { Category, MenuItem, PriceTier } from "../../../types/menu";

/** Removes incomplete/invalid price tiers and sorts remaining tiers by ascending `minQty`. */
const cleanTiers = (tiers: PriceTier[]): PriceTier[] =>
  tiers
    .filter((t) => t.minQty > 0 && t.unitPrice >= 0)
    .sort((a, b) => a.minQty - b.minQty);

/** Creates a new category document in the `categories` collection. */
export async function addCategory(name: string, displayOrder: number) {
  await addDoc(collection(db, "categories"), {
    name: name.trim(),
    displayOrder,
  });
}

/** Updates an existing category's display name and sort order. */
export async function updateCategory(
  id: string,
  name: string,
  displayOrder: number,
) {
  const trimmed = name.trim();
  if (!trimmed) return;
  const orderNum = Number.isFinite(displayOrder) ? displayOrder : 1;
  await updateDoc(doc(db, "categories", id), {
    name: trimmed,
    displayOrder: orderNum,
  });
}

/**
 * Deletes an empty category document after verifying against live Firestore data.
 * Blocks deletion when menu items still reference the category to avoid orphaned dishes.
 */
export async function deleteCategory(cat: Category, menuItems: MenuItem[]) {
  const localCount = menuItems.filter((m) => m.categoryId === cat.id).length;
  if (localCount > 0) {
    alert(
      `Cannot delete "${cat.name}" because ${localCount} menu ${localCount === 1 ? "item still belongs" : "items still belong"} to it.\n\nPlease move or delete those items first.`,
    );
    return;
  }

  // Re-check directly in Firestore so a concurrently added item isn't orphaned.
  const serverSnap = await getDocs(
    query(collection(db, "menuItems"), where("categoryId", "==", cat.id)),
  );
  if (!serverSnap.empty) {
    alert(
      `Cannot delete "${cat.name}" because ${serverSnap.size} menu ${serverSnap.size === 1 ? "item still belongs" : "items still belong"} to it in the database.\n\nPlease move or delete those items first.`,
    );
    return;
  }

  if (!confirm(`Delete category "${cat.name}"?`)) {
    return;
  }
  await deleteDoc(doc(db, "categories", cat.id));
}

/** Raw form values accepted by {@link addMenuItem} and {@link updateMenuItem}. */
export interface MenuItemFormInput {
  categoryId: string;
  name: string;
  description: string;
  price: string;
  priceUnit: string;
  minQty: string;
  maxQty: string;
  dietaryTags: string;
  optionalDietaryTags?: string;
  defaultSpiceLevel?: string;
  isPopular?: boolean;
  leadTimeDays?: string;
  isBundle?: boolean;
  isTaxable?: boolean;
  bundleIncludes?: string;
  imageId?: string;
  imageUrl?: string;
  tiers: PriceTier[];
  isAvailable?: boolean;
}

/**
 * Strictly requires `rawUrl` to be either blank or a permanent Firebase-saved
 * compressed data URL (external links are never stored directly on menu items).
 */
function assertSavedFirebaseImage(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  if (!isSavedInFirebase(trimmed)) {
    alert(
      "Only photos saved inside your Firebase library can be used on menu items.\n\nPlease use Upload to Library, Find Online, or Save to Library first.",
    );
    return null;
  }
  return trimmed;
}

/**
 * Validates and creates a new menu item in the `menuItems` collection.
 * Returns `false` if validation fails (e.g., `maxQty < minQty`), otherwise `true`.
 */
export async function addMenuItem(input: MenuItemFormInput): Promise<boolean> {
  const parsedPrice = input.price.trim() ? parseFloat(input.price) : 0;
  const parsedMin = input.minQty.trim()
    ? parseInt(input.minQty, 10)
    : undefined;
  const parsedMax = input.maxQty.trim()
    ? parseInt(input.maxQty, 10)
    : undefined;

  // Reject inconsistent quantity bounds before writing to Firestore.
  if (
    parsedMin !== undefined &&
    parsedMax !== undefined &&
    parsedMax < parsedMin
  ) {
    alert("Max Quantity cannot be less than Min Quantity.");
    return false;
  }

  const checkedImageUrl = assertSavedFirebaseImage(input.imageUrl || "");
  if (checkedImageUrl === null) return false;
  const trimmedImageId = (input.imageId || "").trim();

  // Split comma-separated dietary tags into trimmed non-empty entries.
  const tags = input.dietaryTags
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  const optionalTags = (input.optionalDietaryTags || "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  const parsedLead = input.leadTimeDays?.trim()
    ? parseInt(input.leadTimeDays, 10)
    : undefined;
  const trimmedBundleIncludes = (input.bundleIncludes || "").trim();

  await addDoc(collection(db, "menuItems"), {
    categoryId: input.categoryId,
    name: input.name.trim(),
    description: input.description.trim(),
    price: Number.isNaN(parsedPrice) ? 0 : parsedPrice,
    priceUnit: input.priceUnit.trim() || "per tray",
    // Omit optional quantity fields on create when blank or non-positive.
    ...(parsedMin !== undefined && !Number.isNaN(parsedMin) && parsedMin > 0
      ? { minQuantity: parsedMin }
      : {}),
    ...(parsedMax !== undefined && !Number.isNaN(parsedMax) && parsedMax > 0
      ? { maxQuantity: parsedMax }
      : {}),
    ...(input.isPopular ? { isPopular: true } : {}),
    ...(parsedLead !== undefined && !Number.isNaN(parsedLead) && parsedLead > 0
      ? { leadTimeDays: parsedLead }
      : {}),
    ...(input.isBundle ? { isBundle: true } : {}),
    ...(input.isTaxable ? { isTaxable: true } : {}),
    ...(input.isBundle && trimmedBundleIncludes
      ? { bundleIncludes: trimmedBundleIncludes }
      : {}),
    ...(checkedImageUrl ? { imageUrl: checkedImageUrl } : {}),
    ...(checkedImageUrl && trimmedImageId ? { imageId: trimmedImageId } : {}),
    priceTiers: cleanTiers(input.tiers),
    dietaryTags: tags,
    ...(optionalTags.length > 0 ? { optionalDietaryTags: optionalTags } : {}),
    ...(input.defaultSpiceLevel?.trim()
      ? { defaultSpiceLevel: input.defaultSpiceLevel.trim() }
      : {}),
    isAvailable: true,
  });

  return true;
}

/**
 * Validates and updates an existing menu item document.
 * Writes `null` for cleared optional quantity limits so previously saved bounds are removed.
 * Returns `false` if validation fails, otherwise `true`.
 */
export async function updateMenuItem(
  id: string,
  input: MenuItemFormInput,
): Promise<boolean> {
  const parsedPrice = input.price.trim() ? parseFloat(input.price) : 0;
  const parsedMin = input.minQty.trim() ? parseInt(input.minQty, 10) : null;
  const parsedMax = input.maxQty.trim() ? parseInt(input.maxQty, 10) : null;

  // Reject inconsistent quantity bounds before updating Firestore.
  if (parsedMin !== null && parsedMax !== null && parsedMax < parsedMin) {
    alert("Max Quantity cannot be less than Min Quantity.");
    return false;
  }

  const checkedImageUrl = assertSavedFirebaseImage(input.imageUrl || "");
  if (checkedImageUrl === null) return false;
  const trimmedImageId = (input.imageId || "").trim();

  const tags = input.dietaryTags
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  const optionalTags = (input.optionalDietaryTags || "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  const parsedLead = input.leadTimeDays?.trim()
    ? parseInt(input.leadTimeDays, 10)
    : null;
  const trimmedBundleIncludes = (input.bundleIncludes || "").trim();

  await updateDoc(doc(db, "menuItems", id), {
    categoryId: input.categoryId,
    name: input.name.trim(),
    description: input.description.trim(),
    price: Number.isNaN(parsedPrice) ? 0 : parsedPrice,
    priceUnit: input.priceUnit.trim() || "per tray",
    // Explicitly store null when blank/invalid so existing bounds are cleared on update.
    minQuantity:
      parsedMin !== null && !Number.isNaN(parsedMin) && parsedMin > 0
        ? parsedMin
        : null,
    maxQuantity:
      parsedMax !== null && !Number.isNaN(parsedMax) && parsedMax > 0
        ? parsedMax
        : null,
    isPopular: Boolean(input.isPopular),
    leadTimeDays:
      parsedLead !== null && !Number.isNaN(parsedLead) && parsedLead > 0
        ? parsedLead
        : null,
    isBundle: Boolean(input.isBundle),
    isTaxable: Boolean(input.isTaxable),
    bundleIncludes:
      input.isBundle && trimmedBundleIncludes ? trimmedBundleIncludes : null,
    imageUrl: checkedImageUrl || null,
    imageId: checkedImageUrl && trimmedImageId ? trimmedImageId : null,
    priceTiers: cleanTiers(input.tiers),
    dietaryTags: tags,
    optionalDietaryTags: optionalTags,
    defaultSpiceLevel: input.defaultSpiceLevel?.trim() || null,
    isAvailable: input.isAvailable ?? true,
  });

  return true;
}

/** Deletes a menu item document after user confirmation. */
export async function deleteMenuItem(item: MenuItem) {
  if (!confirm(`Delete menu item "${item.name}"?`)) return;
  await deleteDoc(doc(db, "menuItems", item.id));
}

/** Flips a menu item's public visibility (`isAvailable`) in Firestore. */
export async function toggleMenuItemAvailability(item: MenuItem) {
  await updateDoc(doc(db, "menuItems", item.id), {
    isAvailable: !item.isAvailable,
  });
}
