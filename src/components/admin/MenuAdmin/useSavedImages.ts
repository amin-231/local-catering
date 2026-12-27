/**
 * @fileoverview Live Firestore subscription hook returning all permanently saved
 * dish photos from the `savedImages` collection, sorted newest first.
 */
import { useEffect, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../../../lib/firebase";
import type { SavedImage } from "../../../types/menu";

function getCreatedMillis(createdAt: unknown): number {
  if (!createdAt || typeof createdAt !== "object") return 0;
  if ("toMillis" in createdAt && typeof (createdAt as { toMillis?: unknown }).toMillis === "function") {
    return (createdAt as { toMillis: () => number }).toMillis();
  }
  if ("seconds" in createdAt && typeof (createdAt as { seconds?: unknown }).seconds === "number") {
    return (createdAt as { seconds: number }).seconds * 1000;
  }
  return 0;
}

/** Subscribes to the admin's `savedImages` library in real time. */
export function useSavedImages() {
  const [savedImages, setSavedImages] = useState<SavedImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, "savedImages"),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SavedImage, "id">),
        }));
        // Sort client-side so docs without a resolved serverTimestamp still load cleanly.
        list.sort(
          (a, b) => getCreatedMillis(b.createdAt) - getCreatedMillis(a.createdAt),
        );
        setSavedImages(list);
        setLoading(false);
        setError("");
      },
      (err) => {
        console.error("Failed to load savedImages:", err);
        const code =
          typeof err === "object" && err !== null && "code" in err
            ? String((err as { code?: unknown }).code)
            : "";
        setLoading(false);
        setError(
          code === "permission-denied"
            ? "Could not load saved images library (permission-denied). Refresh the page or sign out and back into /admin with the admin account."
            : code
              ? `Could not load saved images library (${code}).`
              : "Could not load saved images library.",
        );
      },
    );

    return () => unsub();
  }, []);

  return { savedImages, loading, error };
}
