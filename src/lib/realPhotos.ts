/**
 * @fileoverview Live subscription & CRUD helpers for the `realPhotos` collection:
 * authentic homemade kitchen photos uploaded directly from the owner's device
 * (never taken from online search/links) and featured on the public Home page.
 */
import { useEffect, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { db } from "./firebase";
import { compressImageFile } from "./imageUtils";
import type { RealPhoto } from "../types/menu";

function getMillis(createdAt: unknown): number {
  if (!createdAt || typeof createdAt !== "object") return 0;
  if (
    "toMillis" in createdAt &&
    typeof (createdAt as { toMillis?: unknown }).toMillis === "function"
  ) {
    return (createdAt as { toMillis: () => number }).toMillis();
  }
  if (
    "seconds" in createdAt &&
    typeof (createdAt as { seconds?: unknown }).seconds === "number"
  ) {
    return (createdAt as { seconds: number }).seconds * 1000;
  }
  return 0;
}

/** Subscribes to the public `realPhotos` kitchen gallery, newest first. */
export function useRealPhotos() {
  const [realPhotos, setRealPhotos] = useState<RealPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, "realPhotos"),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<RealPhoto, "id">),
        }));
        list.sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
        setRealPhotos(list);
        setLoading(false);
        setError("");
      },
      (err) => {
        console.error("Failed to load realPhotos:", err);
        const code =
          typeof err === "object" && err !== null && "code" in err
            ? String((err as { code?: unknown }).code)
            : "";
        setLoading(false);
        setError(
          code
            ? `Could not load real kitchen photos (${code}).`
            : "Could not load real kitchen photos.",
        );
      },
    );
    return () => unsub();
  }, []);

  return { realPhotos, loading, error };
}

/** Compresses and uploads an authentic device photo into `realPhotos`. */
export async function uploadRealPhoto(
  file: File,
  caption: string,
  dishName?: string,
): Promise<RealPhoto> {
  const dataUrl = await compressImageFile(file);
  const cleanCaption =
    caption.trim() ||
    dishName?.trim() ||
    file.name.replace(/\.[^.]+$/, "").trim() ||
    "Fresh from our kitchen";
  const cleanDish = (dishName || "").trim();

  const ref = await addDoc(collection(db, "realPhotos"), {
    caption: cleanCaption.slice(0, 160),
    dishName: cleanDish.slice(0, 80),
    dataUrl,
    createdAt: serverTimestamp(),
  });

  return {
    id: ref.id,
    caption: cleanCaption.slice(0, 160),
    dishName: cleanDish.slice(0, 80),
    dataUrl,
  };
}

/** Updates the caption and optional dish name of a real kitchen photo. */
export async function updateRealPhoto(
  id: string,
  updates: { caption: string; dishName: string },
): Promise<void> {
  await updateDoc(doc(db, "realPhotos", id), {
    caption: updates.caption.trim().slice(0, 160) || "Fresh from our kitchen",
    dishName: updates.dishName.trim().slice(0, 80),
  });
}

/** Deletes a photo from the `realPhotos` gallery after confirmation. */
export async function deleteRealPhoto(photo: RealPhoto): Promise<void> {
  if (!confirm(`Delete real photo "${photo.caption}" from the Home gallery?`)) {
    return;
  }
  await deleteDoc(doc(db, "realPhotos", photo.id));
}
