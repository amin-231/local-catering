/**
 * @fileoverview Centralized built-in preset options for quick-pick selectors across
 * cancellations, menu units, discounts, pause notes, and blackout dates.
 * These developer-provided defaults remain untouched; admins can add custom options
 * on top of them inside Settings -> Custom Options (`siteSettings/customOptions`).
 */
import type { QuickOptionListKey } from "../types/settings";

export const PRICE_UNIT_OPTIONS = [
  "per tray",
  "per half tray",
  "per full tray",
  "per piece",
  "per dozen",
  "per lb",
  "per person",
  "per package",
  "per item",
] as const;

/** Built-in permanent dietary & allergen tags (always true for the dish). */
export const DIETARY_TAG_OPTIONS = [
  "Vegetarian",
  "Vegan",
  "Gluten-Free",
  "Dairy-Free",
  "Nut-Free",
  "Halal",
  "Kosher",
  "Egg-Free",
  "Soy-Free",
  "No Onion / No Garlic",
  "Contains Nuts",
  "Contains Dairy",
  "Contains Gluten",
  "Mild",
  "Medium Spice",
  "Spicy",
] as const;

/** Built-in optional / on-request customization tags (can be modified when ordered). */
export const OPTIONAL_DIETARY_TAG_OPTIONS = [
  "Can be made Vegetarian",
  "Can be made Vegan",
  "Can be made Gluten-Free",
  "Can be made Dairy-Free",
  "Can be made Nut-Free",
  "No Onion / No Garlic option",
  "Mild / Kid-Friendly option",
  "Less Oil option",
  "Low Sodium option",
  "Extra Spicy option",
  "Low Sugar / Sugar-Free option",
] as const;

/** Clean customer-facing dietary preferences offered in My Profile auto-filter. */
export const CUSTOMER_DIETARY_PREFERENCE_DEFAULTS = [
  "Vegetarian",
  "Vegan",
  "Gluten-Free",
  "Dairy-Free",
  "Nut-Free",
  "Halal",
  "Kosher",
  "Egg-Free",
  "No Onion / No Garlic",
] as const;

/** Normalizes a permanent or optional tag so `"Can be made Vegan"` matches `"Vegan"`. */
export function normalizeDietaryTagKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^can be made\s+/i, "")
    .replace(/\s+option$/i, "")
    .trim();
}

/** Formats an optional tag label without repeating `"Can be made:"`. */
export function formatOptionalDietaryTag(raw: string): string {
  const clean = raw.trim();
  if (/^can be made\s+/i.test(clean) || /\s+option$/i.test(clean)) {
    return clean;
  }
  return `Can be made ${clean}`;
}

export const CUSTOMER_INSTANT_CANCEL_REASONS = [
  "Date changed",
  "Guest count changed",
  "Ordered by mistake",
  "No longer needed",
] as const;

export const CUSTOMER_CANCEL_REQUEST_REASONS = [
  "Event date changed",
  "Event cancelled",
  "Guest count changed",
  "Personal emergency",
] as const;

export const ADMIN_CANCEL_CUSTOMER_MESSAGES = [
  "Kitchen unavailable on this date",
  "Schedule conflict",
  "Out of specialty ingredients",
  "Customer requested by phone",
  "Unable to reach customer to confirm",
] as const;

export const ADMIN_DECLINE_REQUEST_MESSAGES = [
  "Groceries/ingredients already purchased",
  "Preparation has already started",
  "Too close to event date — please call us",
  "Date is reserved for your event — please call us",
] as const;

export const ADMIN_PRIVATE_CANCEL_NOTES = [
  "Refunded via Zelle",
  "Refunded via Venmo / Cash",
  "Refunded to Card",
  "Deposit kept (ingredients bought)",
  "No-show — ask for deposit next time",
  "Rescheduled to a new order",
] as const;

export const ADMIN_DISCOUNT_NOTES = [
  "Repeat / loyal customer",
  "Negotiated on phone",
  "Family / friend discount",
  "Large order courtesy",
  "Price adjustment",
] as const;

export const ADMIN_PAUSE_CANCEL_NOTES = [
  "Weekend date reserved for your event",
  "Specialty ingredients planned",
  "Deposit holds your booking date",
  "Large event — call us for any changes",
] as const;

export const BLACKOUT_DATE_REASONS = [
  "Fully booked",
  "Wedding catering",
  "Family vacation",
  "Kitchen closed / holiday",
] as const;

export const ORDER_CHANGE_REASONS = [
  "Customer called to change",
  "Customer texted / emailed",
  "Customer requested in person",
  "Schedule / kitchen adjustment",
  "Payment received / updated",
  "Fixed entry mistake",
] as const;

export interface QuickOptionListMeta {
  key: QuickOptionListKey;
  title: string;
  description: string;
  scope: "Customer & Admin" | "Admin Only (Public on Menu)" | "Admin Only (Internal)";
  defaults: readonly string[];
  placeholder: string;
}

/** Ordered catalog powering Settings -> Custom Options. */
export const QUICK_OPTION_LISTS: readonly QuickOptionListMeta[] = [
  {
    key: "priceUnits",
    title: "Menu Item Price Units",
    description: "Units shown when adding or editing menu items.",
    scope: "Admin Only (Public on Menu)",
    defaults: PRICE_UNIT_OPTIONS,
    placeholder: "e.g., per container, per pot, per box",
  },
  {
    key: "dietaryTags",
    title: "Permanent Menu Dietary Tags",
    description: "Always-true tags baked into a dish (including allergens like Contains Nuts/Dairy).",
    scope: "Customer & Admin",
    defaults: DIETARY_TAG_OPTIONS,
    placeholder: "e.g., Halal, Soy-Free, High Protein, Keto",
  },
  {
    key: "optionalDietaryTags",
    title: "Optional / On-Request Dietary Tags",
    description: "Customizations the kitchen can make if requested (kept separate from permanent tags).",
    scope: "Customer & Admin",
    defaults: OPTIONAL_DIETARY_TAG_OPTIONS,
    placeholder: "e.g., Can be made Keto, Less Ghee option",
  },
  {
    key: "customerInstantCancelReasons",
    title: "Customer Cancel Reasons (Pending Orders)",
    description: "Quick reasons customers can tap when cancelling before acceptance.",
    scope: "Customer & Admin",
    defaults: CUSTOMER_INSTANT_CANCEL_REASONS,
    placeholder: "e.g., Venue changed, Weather concern",
  },
  {
    key: "customerCancelRequestReasons",
    title: "Customer Cancel Request Reasons (Accepted Orders)",
    description: "Quick reasons customers can tap when requesting cancellation in Hybrid mode.",
    scope: "Customer & Admin",
    defaults: CUSTOMER_CANCEL_REQUEST_REASONS,
    placeholder: "e.g., Postponed to next month",
  },
  {
    key: "adminCancelCustomerMessages",
    title: "Admin Cancel Messages (Shown to Customer)",
    description: "Quick messages shown to the customer and receipt when you cancel an order.",
    scope: "Customer & Admin",
    defaults: ADMIN_CANCEL_CUSTOMER_MESSAGES,
    placeholder: "e.g., Family emergency, Power outage",
  },
  {
    key: "adminDeclineRequestMessages",
    title: "Admin Decline Cancel Request Messages",
    description: "Quick messages sent back to customers when you keep an accepted order active.",
    scope: "Customer & Admin",
    defaults: ADMIN_DECLINE_REQUEST_MESSAGES,
    placeholder: "e.g., Trays are already packed for pickup",
  },
  {
    key: "adminPauseCancelNotes",
    title: "Pause Online Cancel Messages (Shown to Customer)",
    description: "Quick notes shown when you pause the Cancel button on a specific order.",
    scope: "Customer & Admin",
    defaults: ADMIN_PAUSE_CANCEL_NOTES,
    placeholder: "e.g., Custom menu items already ordered",
  },
  {
    key: "blackoutDateReasons",
    title: "Unavailable / Blackout Date Reasons",
    description: "Quick reasons shown on Checkout when you block a date in Prep & Dates.",
    scope: "Customer & Admin",
    defaults: BLACKOUT_DATE_REASONS,
    placeholder: "e.g., Holiday catering rush, Private event",
  },
  {
    key: "adminPrivateCancelNotes",
    title: "Private Admin Cancelled Notes (Internal)",
    description: "Personal notes saved only for you on cancelled orders (never shown to customers).",
    scope: "Admin Only (Internal)",
    defaults: ADMIN_PRIVATE_CANCEL_NOTES,
    placeholder: "e.g., Issued store credit for next order",
  },
  {
    key: "adminDiscountNotes",
    title: "Internal Discount Notes (Internal)",
    description: "Private reasons saved when giving discounts (never printed on receipts).",
    scope: "Admin Only (Internal)",
    defaults: ADMIN_DISCOUNT_NOTES,
    placeholder: "e.g., Referral thank-you, First-time event",
  },
  {
    key: "orderChangeReasons",
    title: "Order Edit / Change Reasons",
    description: "Quick reasons recorded when updating an existing order's times, discounts, or payment.",
    scope: "Admin Only (Internal)",
    defaults: ORDER_CHANGE_REASONS,
    placeholder: "e.g., Event venue updated by planner",
  },
];

/** Merges built-in defaults with admin-added custom options, removing case-insensitive duplicates. */
export function mergeQuickOptions(
  defaults: readonly string[],
  custom: readonly string[] = [],
): string[] {
  const seen = new Set(defaults.map((d) => d.trim().toLowerCase()));
  const result = [...defaults];
  for (const raw of custom) {
    const clean = raw.trim();
    const key = clean.toLowerCase();
    if (!clean || seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
  }
  return result;
}
