/**
 * @fileoverview Shared TypeScript types for Firestore `siteSettings` documents:
 * public business contact info (`siteSettings/business`) and editable
 * cancellation policy thresholds (`siteSettings/policy`).
 */

/** Public business contact & pick-up details stored in `siteSettings/business`. */
export interface BusinessInfo {
  businessName: string;
  /** Optional compressed base64 logo shown in header, footer, and receipts. */
  logoDataUrl?: string;
  phone: string;
  email: string;
  pickupArea: string;
  hours: string;
  note: string;
}

/**
 * Active online cancellation scenario controlled from the Admin Policy page:
 * - `"before_accept_only"` (default): customers can cancel online ONLY while pending;
 *   once accepted, there is no online cancel button and they must call.
 * - `"hybrid"`: instant cancel while pending; Cancel Request (for approval) once accepted.
 * - `"call_only"`: disables all online cancellation (great for holiday/wedding rushes).
 */
export type CancelMode = "before_accept_only" | "hybrid" | "call_only";

/** Editable self-cancellation thresholds and mode stored in `siteSettings/policy`. */
export interface CancelPolicySettings {
  /** Which online cancellation scenario is currently active. */
  cancelMode: CancelMode;
  /** Orders at or above this total ($) require calling to cancel. */
  maxSelfCancelTotal: number;
  /** Orders due within this many hours require calling to cancel. */
  minHoursBeforeEventForSelfCancel: number;
  /** Optional home-kitchen / cottage-food disclosure (hidden on Policies when empty). */
  homeKitchenNotice?: string;
  /** Optional extra food-handling or state-specific policy note (hidden when empty). */
  customPolicyNote?: string;
}

/** A single blackout / fully booked date stored in `siteSettings/availability`. */
export interface BlockedDateEntry {
  /** Local date string (`YYYY-MM-DD`). */
  date: string;
  /** Optional reason displayed to customers (e.g., "Fully booked — Wedding"). */
  reason: string;
}

/** Payment method keys selectable in operations settings. */
export type EnabledPaymentMethod =
  | "zelle"
  | "cash"
  | "venmo"
  | "check"
  | "credit_card"
  | "debit_card"
  | "other";

/** Keys for customizable quick-pick option lists stored in `siteSettings/customOptions`. */
export type QuickOptionListKey =
  | "priceUnits"
  | "dietaryTags"
  | "optionalDietaryTags"
  | "customerInstantCancelReasons"
  | "customerCancelRequestReasons"
  | "adminCancelCustomerMessages"
  | "adminDeclineRequestMessages"
  | "adminPrivateCancelNotes"
  | "adminDiscountNotes"
  | "adminPauseCancelNotes"
  | "blackoutDateReasons"
  | "orderChangeReasons";

/** Map of admin-added custom presets layered after the built-in developer defaults. */
export type CustomOptionsMap = Partial<Record<QuickOptionListKey, string[]>>;

/** Controls which items sales tax applies to when `taxRatePercent > 0`. */
export type TaxAppliesTo = "taxable_items_only" | "all_items";

/**
 * Everyday storefront & kitchen operations settings stored in
 * `siteSettings/operations` (all editable from `/admin/settings`).
 */
export interface OperationsSettings {
  /** Flat delivery fee ($) charged on delivery orders (`0` = free/disabled). */
  deliveryFee: number;
  /** Order subtotal ($) at or above which delivery is free (`0` = never waived). */
  freeDeliveryOver: number;
  /** Minimum subtotal ($) required for delivery orders (`0` = no minimum). */
  deliveryMinOrder: number;
  /** Site-wide default advance notice in days (overridden by item `leadTimeDays`). */
  defaultLeadTimeDays: number;
  /** Soft capacity cap per date (`0` = unlimited). */
  maxOrdersPerDay: number;
  /** Payment methods toggled on for Checkout / Policies display. */
  acceptedPaymentMethods: EnabledPaymentMethod[];
  /** Customer-facing payment note shown on Checkout and Receipts. */
  paymentInstructions: string;
  /** Shows a top announcement banner across all public storefront pages. */
  announcementEnabled: boolean;
  /** Banner text shown when `announcementEnabled` is true. */
  announcementMessage: string;
  /** Temporarily disables submitting new online order requests on Checkout. */
  pauseNewOrders: boolean;
  /** Optional sales tax percentage (`0` = disabled, no tax line shown). */
  taxRatePercent: number;
  /** Whether tax applies only to items marked Taxable (default) or all items. */
  taxAppliesTo: TaxAppliesTo;
  /** Whether sales tax also applies to the delivery fee (depends on state law). */
  taxDeliveryFee: boolean;
  /** Optional custom thank-you / reheating message printed on every receipt. */
  receiptFooterNote: string;
  /** Enables saved customer dietary preferences & personalized menu filtering. */
  enableCustomerDietaryPrefs: boolean;
  /** Enables the drag-to-select spice/hotness slider on Checkout & My Profile. */
  enableSpiceLevelSlider: boolean;
}

/** Recurrence mode for a scheduled settings/policy override rule. */
export type ScheduleRecurrence = "once" | "weekly" | "monthly" | "yearly";

/** Optional subset of `OperationsSettings` that a scheduled rule can override. */
export interface ScheduleOperationsOverrides {
  deliveryFee?: number;
  freeDeliveryOver?: number;
  deliveryMinOrder?: number;
  defaultLeadTimeDays?: number;
  maxOrdersPerDay?: number;
  pauseNewOrders?: boolean;
  announcementEnabled?: boolean;
  announcementMessage?: string;
}

/** Optional subset of `CancelPolicySettings` that a scheduled rule can override. */
export interface SchedulePolicyOverrides {
  cancelMode?: CancelMode;
  maxSelfCancelTotal?: number;
  minHoursBeforeEventForSelfCancel?: number;
}

/**
 * Temporary or recurring override rule stored in `siteSettings/schedules`.
 * Leaves regular day-to-day defaults untouched while applying overrides on
 * matching dates, days of week, days of month, or yearly date ranges.
 */
export interface ScheduleOverrideRule {
  id: string;
  name: string;
  enabled: boolean;
  recurrence: ScheduleRecurrence;
  /** Used when `recurrence === "once"` (`YYYY-MM-DD`). */
  startDate?: string;
  endDate?: string;
  /** Used when `recurrence === "weekly"` (`0` = Sun .. `6` = Sat). */
  daysOfWeek?: number[];
  /** Used when `recurrence === "monthly"` (`1..31`, wraps if start > end). */
  dayStart?: number;
  dayEnd?: number;
  /** Used when `recurrence === "yearly"` (`MM-DD`, wraps if start > end). */
  monthDayStart?: string;
  monthDayEnd?: string;
  operationsOverrides: ScheduleOperationsOverrides;
  policyOverrides: SchedulePolicyOverrides;
}
