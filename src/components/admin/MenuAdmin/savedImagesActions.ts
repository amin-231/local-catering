/**
 * @fileoverview Firestore CRUD helpers for the admin's reusable `savedImages`
 * photo library. Every photo saved here is a compressed JPEG data URL so menu
 * items only ever reference permanent Firebase-hosted images (no external link rot).
 */
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { db } from "../../../lib/firebase";
import {
  compressImageFile,
  downloadAndCompressImageUrl,
  isSavedInFirebase,
} from "../../../lib/imageUtils";
import type { SavedImage } from "../../../types/menu";

/** Saves a compressed device-uploaded photo into `savedImages` and returns the new record. */
export async function uploadImageToLibrary(
  file: File,
  label?: string,
  categoryId?: string,
): Promise<SavedImage> {
  const dataUrl = await compressImageFile(file);
  const cleanLabel =
    label?.trim() || file.name.replace(/\.[^.]+$/, "").trim() || "Dish Photo";
  const cleanCategoryId = categoryId?.trim() || null;

  const docRef = await addDoc(collection(db, "savedImages"), {
    label: cleanLabel.slice(0, 120),
    categoryId: cleanCategoryId,
    dataUrl,
    sourceType: "upload",
    createdAt: serverTimestamp(),
  });

  return {
    id: docRef.id,
    label: cleanLabel.slice(0, 120),
    categoryId: cleanCategoryId,
    dataUrl,
    sourceType: "upload",
  };
}

/**
 * Downloads an external image URL (online search or pasted link), compresses it,
 * and saves a permanent copy inside `savedImages`. Never saves raw external URLs.
 */
export async function saveUrlImageToLibrary(
  rawUrl: string,
  label: string,
  sourceType: "online" | "url",
  categoryId?: string,
): Promise<SavedImage> {
  const dataUrl = await downloadAndCompressImageUrl(rawUrl);
  if (!isSavedInFirebase(dataUrl)) {
    throw new Error("Could not convert that image into a saved Firebase copy.");
  }

  const cleanLabel = label.trim() || "Saved Dish Photo";
  const cleanCategoryId = categoryId?.trim() || null;
  const docRef = await addDoc(collection(db, "savedImages"), {
    label: cleanLabel.slice(0, 120),
    categoryId: cleanCategoryId,
    dataUrl,
    sourceType,
    createdAt: serverTimestamp(),
  });

  return {
    id: docRef.id,
    label: cleanLabel.slice(0, 120),
    categoryId: cleanCategoryId,
    dataUrl,
    sourceType,
  };
}

/** Updates a saved image's label and/or assigned category ID. */
export async function updateSavedImage(
  id: string,
  updates: { label: string; categoryId: string | null },
): Promise<void> {
  const cleanLabel = updates.label.trim().slice(0, 120) || "Dish Photo";
  await updateDoc(doc(db, "savedImages", id), {
    label: cleanLabel,
    categoryId: updates.categoryId?.trim() || null,
  });
}

/** Deletes a saved image from the admin library (existing dishes keep their own copied `imageUrl`). */
export async function deleteSavedImage(image: SavedImage): Promise<void> {
  if (
    !confirm(
      `Remove "${image.label}" from your saved image library?\n\nAny menu item already using this photo will keep its own copy until you pick a different image.`,
    )
  ) {
    return;
  }
  await deleteDoc(doc(db, "savedImages", image.id));
}
