/**
 * @fileoverview Types for admin-editable public storefront showcase slots
 * stored in the `showcaseMedia` Firestore collection.
 */
import type { Timestamp } from "firebase/firestore";

export type ShowcaseSlotId =
  | "home-hero"
  | "home-featured-1"
  | "home-featured-2"
  | "home-featured-3"
  | "about-hero"
  | "about-story"
  | "menu-banner"
  | "login-welcome";

export interface ShowcaseSlotDef {
  id: ShowcaseSlotId;
  pageLabel: string;
  label: string;
  aspectHint: string;
  defaultTitle: string;
  defaultSubtitle: string;
  defaultAlt: string;
  /** Whether the public slot displays its editable title/subtitle copy. */
  hasTextFields: boolean;
}

export interface ShowcaseMediaItem {
  id: ShowcaseSlotId;
  /** Compressed base64 data URL (empty string when only text was customized). */
  dataUrl: string;
  title: string;
  subtitle: string;
  alt: string;
  updatedAt?: Timestamp;
}
