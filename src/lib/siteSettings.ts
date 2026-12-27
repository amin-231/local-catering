/**
 * @fileoverview Shared React context, defaults, hook, and helpers for live
 * Firestore `siteSettings` (`business` info and `policy` cancellation limits).
 */
import { createContext, useContext } from "react";
import { CANCEL_POLICY } from "./cancelPolicy";
import type {
  BlockedDateEntry,
  BusinessInfo,
  CancelPolicySettings,
  CustomOptionsMap,
  OperationsSettings,
  ScheduleOverrideRule,
} from "../types/settings";

/** Default public contact info shown until the admin saves `siteSettings/business`. */
export const DEFAULT_BUSINESS_INFO: BusinessInfo = {
  businessName: "Local Catering",
  logoDataUrl: "",
  phone: "",
  email: "",
  pickupArea: "",
  hours: "",
  note: "",
};

/** Default everyday operations settings used until `siteSettings/operations` is saved. */
export const DEFAULT_OPERATIONS_SETTINGS: OperationsSettings = {
  deliveryFee: 0,
  freeDeliveryOver: 150,
  deliveryMinOrder: 0,
  defaultLeadTimeDays: 2,
  maxOrdersPerDay: 0,
  acceptedPaymentMethods: [
    "zelle",
    "cash",
    "venmo",
    "check",
    "credit_card",
    "debit_card",
    "other",
  ],
  paymentInstructions:
    "Payment details (Zelle, Venmo, Cash, Check, or Card) are shared directly once we confirm your order.",
  announcementEnabled: false,
  announcementMessage: "",
  pauseNewOrders: false,
  taxRatePercent: 0,
  taxAppliesTo: "taxable_items_only",
  taxDeliveryFee: false,
  receiptFooterNote: "Thank you for supporting our family kitchen!",
  enableCustomerDietaryPrefs: true,
  enableSpiceLevelSlider: true,
};

export interface SiteSettingsContextValue {
  businessInfo: BusinessInfo;
  policy: CancelPolicySettings;
  blockedDates: BlockedDateEntry[];
  operations: OperationsSettings;
  scheduleRules: ScheduleOverrideRule[];
  customOptions: CustomOptionsMap;
  loading: boolean;
}

export const SiteSettingsContext = createContext<SiteSettingsContextValue>({
  businessInfo: DEFAULT_BUSINESS_INFO,
  policy: CANCEL_POLICY,
  blockedDates: [],
  operations: DEFAULT_OPERATIONS_SETTINGS,
  scheduleRules: [],
  customOptions: {},
  loading: false,
});

/** Rounds a currency figure to two decimal places safely. */
export const roundMoney = (amount: number): number =>
  Math.round((amount + Number.EPSILON) * 100) / 100;

/**
 * Scales the taxable portion of `items` proportionally when an order-level
 * flat discount is applied so sales tax matches the discounted subtotal.
 */
export function computeDiscountedTaxableSubtotal(
  items: { lineTotal: number; isTaxable?: boolean }[],
  subtotal: number,
  orderDiscount: number,
): number {
  const discountedSubtotal = Math.max(0, subtotal - orderDiscount);
  const rawTaxableSubtotal = items.reduce(
    (sum, item) => sum + (item.isTaxable ? item.lineTotal : 0),
    0,
  );
  return subtotal > 0
    ? rawTaxableSubtotal * (discountedSubtotal / subtotal)
    : 0;
}

/**
 * Computes delivery fee and optional sales tax for a given order subtotal & fulfillment type.
 * When `ops.taxAppliesTo === "taxable_items_only"` (default), pass `taxableSubtotal`
 * summed from items marked `isTaxable` (e.g., beverages or equipment rentals).
 */
export function computeCheckoutCharges(
  subtotal: number,
  fulfillmentType: "pickup" | "delivery",
  ops: OperationsSettings,
  taxableSubtotal = 0,
): { deliveryFee: number; taxAmount: number; totalAmount: number } {
  const deliveryFee =
    fulfillmentType === "delivery" &&
    ops.deliveryFee > 0 &&
    (ops.freeDeliveryOver <= 0 || subtotal < ops.freeDeliveryOver)
      ? roundMoney(ops.deliveryFee)
      : 0;
  const baseTaxable =
    ops.taxAppliesTo === "all_items"
      ? Math.max(0, subtotal)
      : Math.max(0, taxableSubtotal);
  const taxableTotal = baseTaxable + (ops.taxDeliveryFee ? deliveryFee : 0);
  const taxAmount =
    ops.taxRatePercent > 0
      ? roundMoney(taxableTotal * (ops.taxRatePercent / 100))
      : 0;
  return {
    deliveryFee,
    taxAmount,
    totalAmount: roundMoney(subtotal + deliveryFee + taxAmount),
  };
}

/** Sanitizes a human-entered phone string into a `tel:` URI href. */
export const toTelHref = (phone: string): string =>
  `tel:${phone.replace(/[^\d+]/g, "")}`;

/** Reads live business contact info and cancellation policy thresholds. */
export function useSiteSettings(): SiteSettingsContextValue {
  return useContext(SiteSettingsContext);
}
