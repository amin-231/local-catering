/**
 * @file Shared constants, re-exported helpers, and pure calculation utilities
 * used across the OrdersAdmin module.
 */
import { roundMoney } from "../../../lib/siteSettings";
import type { PaymentStatus } from "../../../types/order";
export {
  getCustomerCancelEligibility,
  isGroceriesLocked,
} from "../../../lib/cancelPolicy";
export {
  getCustomerAddresses,
  getGoogleMapsSearchUrl,
} from "../../../lib/customerAddresses";
export {
  formatDateTime,
  getNowLocalDateTime,
  toDateTimeLocalValue,
} from "../../../lib/dateUtils";
export {
  generateOrderNumber,
  getDisplayedDeposit,
  getOrderNumber,
  getOrderSortTime,
  getOrderTotals,
  isBottomOrder,
  matchesOrderNumber,
  ORDER_STATUS_OPTIONS as STATUS_OPTIONS,
  PAYMENT_METHOD_OPTIONS as PAYMENT_METHODS,
  sortOrders,
} from "../../../lib/orderMeta";
export { calculateTieredPricing } from "../../../lib/pricing";

/** Selectable payment statuses paired with badge styling classes. */
export const PAYMENT_STATUS_OPTIONS: {
  value: PaymentStatus;
  label: string;
  badgeClass: string;
}[] = [
  {
    value: "unpaid",
    label: "Unpaid",
    badgeClass: "bg-red-50 text-red-700 border-red-200",
  },
  {
    value: "deposit_paid",
    label: "Deposit Paid",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  {
    value: "paid",
    label: "Paid in Full",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
];

/** Identifiers for the mutually exclusive inline edit panels on an order card. */
export type OrderEditPanel =
  | "discounts"
  | "payment"
  | "times"
  | "accept"
  | "cancel-lock"
  | "cancel"
  | "approve-cancel"
  | "decline-request"
  | "edit-cancel-note";

/** Clamps a raw line total minus a flat `itemDiscount` to >= 0, rounded to cents. */
export const calcDiscountedTotal = (rawTotal: number, itemDiscount = 0) =>
  roundMoney(Math.max(0, rawTotal - itemDiscount));

/** Computes a line item total after subtracting `itemDiscount`, clamped to >= 0. */
export const calcLineTotal = (
  quantity: number,
  appliedUnitPrice: number,
  itemDiscount = 0,
) => calcDiscountedTotal(quantity * appliedUnitPrice, itemDiscount);
