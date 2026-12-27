/**
 * @fileoverview Live subscription and write helpers for admin-editable
 * storefront showcase images, titles, and descriptions (`showcaseMedia/{slotId}`).
 */
import { useEffect, useState } from "react";
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { db } from "./firebase";
import type {
  ShowcaseMediaItem,
  ShowcaseSlotDef,
  ShowcaseSlotId,
} from "../types/showcase";

/** Single source of truth for all editable showcase slots across public pages. */
export const SHOWCASE_SLOTS: ShowcaseSlotDef[] = [
  {
    id: "home-hero",
    pageLabel: "Home",
    label: "Hero Banner Photo",
    aspectHint: "Wide landscape (16:9 or 21:9)",
    defaultTitle: "Fresh Catering Spread",
    defaultSubtitle: "Upload a hero photo in Admin → Photos → Showcase Photos",
    defaultAlt: "Fresh catering spread prepared for events and gatherings",
    hasTextFields: false,
  },
  {
    id: "home-featured-1",
    pageLabel: "Home",
    label: "Featured Dish Card 1",
    aspectHint: "Landscape (4:3)",
    defaultTitle: "Signature Appetizers",
    defaultSubtitle: "Freshly prepared starters and finger foods for any crowd",
    defaultAlt: "Signature catering appetizers",
    hasTextFields: true,
  },
  {
    id: "home-featured-2",
    pageLabel: "Home",
    label: "Featured Dish Card 2",
    aspectHint: "Landscape (4:3)",
    defaultTitle: "Family-Style Entrees",
    defaultSubtitle: "Hearty hot trays crafted from quality seasonal ingredients",
    defaultAlt: "Family-style catering entree tray",
    hasTextFields: true,
  },
  {
    id: "home-featured-3",
    pageLabel: "Home",
    label: "Featured Dish Card 3",
    aspectHint: "Landscape (4:3)",
    defaultTitle: "Homemade Desserts",
    defaultSubtitle: "Sweet finishes baked and packed fresh for your guests",
    defaultAlt: "Homemade catering desserts",
    hasTextFields: true,
  },
  {
    id: "about-hero",
    pageLabel: "About",
    label: "About Hero Banner",
    aspectHint: "Wide landscape (16:9 or 21:9)",
    defaultTitle: "Fresh Ingredients & Care",
    defaultSubtitle: "Upload an About banner in Admin → Photos → Showcase Photos",
    defaultAlt: "Fresh kitchen ingredients and catering prep",
    hasTextFields: false,
  },
  {
    id: "about-story",
    pageLabel: "About",
    label: "About Story Photo",
    aspectHint: "Landscape (4:3)",
    defaultTitle: "From Our Kitchen",
    defaultSubtitle: "Upload a kitchen story photo in Admin → Photos → Showcase Photos",
    defaultAlt: "Homemade dishes freshly plated and ready for catering",
    hasTextFields: false,
  },
  {
    id: "menu-banner",
    pageLabel: "Menu",
    label: "Menu Header Banner",
    aspectHint: "Wide landscape (16:9)",
    defaultTitle: "Live Catering Menu",
    defaultSubtitle: "Upload a Menu banner in Admin → Photos → Showcase Photos",
    defaultAlt: "Catering menu spread prepared for events",
    hasTextFields: false,
  },
  {
    id: "login-welcome",
    pageLabel: "Login",
    label: "Customer Login Side Photo",
    aspectHint: "Portrait (3:4)",
    defaultTitle: "Welcome Back",
    defaultSubtitle: "Upload a welcome photo in Admin → Photos → Showcase Photos",
    defaultAlt: "Warm welcoming catering table setting",
    hasTextFields: false,
  },
];

export const getShowcaseSlotDef = (id: ShowcaseSlotId): ShowcaseSlotDef =>
  SHOWCASE_SLOTS.find((s) => s.id === id) || SHOWCASE_SLOTS[0];

/** Subscribes live to `showcaseMedia` docs keyed by slot ID. */
export function useShowcaseMedia() {
  const [items, setItems] = useState<
    Partial<Record<ShowcaseSlotId, ShowcaseMediaItem>>
  >({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, "showcaseMedia"),
      (snap) => {
        const next: Partial<Record<ShowcaseSlotId, ShowcaseMediaItem>> = {};
        for (const d of snap.docs) {
          const data = d.data() as Omit<ShowcaseMediaItem, "id">;
          const id = d.id as ShowcaseSlotId;
          next[id] = {
            id,
            dataUrl: typeof data.dataUrl === "string" ? data.dataUrl : "",
            title: typeof data.title === "string" ? data.title : "",
            subtitle: typeof data.subtitle === "string" ? data.subtitle : "",
            alt: typeof data.alt === "string" ? data.alt : "",
            updatedAt: data.updatedAt,
          };
        }
        setItems(next);
        setLoading(false);
      },
      (err) => {
        console.error("Failed to load showcaseMedia:", err);
        setLoading(false);
      },
    );
    return () => unsub();
  }, []);

  return { showcaseMedia: items, loading };
}

/** Saves or updates a showcase slot's photo and optional copy in Firestore. */
export async function saveShowcaseSlot(input: {
  id: ShowcaseSlotId;
  dataUrl: string;
  title: string;
  subtitle: string;
  alt: string;
}) {
  await setDoc(doc(db, "showcaseMedia", input.id), {
    dataUrl: input.dataUrl,
    title: input.title.trim().slice(0, 120),
    subtitle: input.subtitle.trim().slice(0, 240),
    alt: input.alt.trim().slice(0, 200),
    updatedAt: serverTimestamp(),
  });
}

/** Resets a showcase slot back to its default placeholder state. */
export async function clearShowcaseSlot(id: ShowcaseSlotId) {
  await deleteDoc(doc(db, "showcaseMedia", id));
}
