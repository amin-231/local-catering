/**
 * Shared TypeScript types for orders, line items, fulfillment options, and payment tracking.
 */

/** Snapshot of a menu item captured inside an order document at creation time. */
export interface OrderItem {
  menuItemId: string;
  name: string;
  quantity: number;
  priceUnit: string;
  basePrice: number;
  appliedUnitPrice: number; // average effective unit price after graduated tiers
  tierBreakdown?: string; // e.g., "10 @ $8.00 + 5 @ $7.00"
  tierSavings?: number; // total dollars saved vs basePrice * quantity
  itemDiscount?: number; // optional manual flat discount ($) on this line item
  /** Snapshot of whether this item was marked taxable (e.g., beverages/rentals) at order time. */
  isTaxable?: boolean;
  /** Optional dietary customizations requested by the customer on this dish (e.g., "Can be made Vegan"). */
  selectedOptionalTags?: string[];
  /** Optional per-item spice/hotness override (e.g., "Mild", "Hot"). */
  spiceLevel?: string;
  lineTotal: number;
}

/** Lifecycle stages for an order; `completed` and `cancelled` sort to the bottom. */
export type OrderStatus =
  | "not_yet_accepted"
  | "accepted"
  | "got_groceries"
  | "in_progress"
  | "completed"
  | "cancelled";

export type FulfillmentType = "pickup" | "delivery";
export type PaymentStatus = "unpaid" | "deposit_paid" | "paid";
export type PaymentMethod =
  | "zelle"
  | "cash"
  | "venmo"
  | "check"
  | "credit_card"
  | "debit_card"
  | "other";

/** Record of an admin edit to an existing order for history & dispute protection. */
export interface OrderChangeEntry {
  id: string;
  timestamp: string;
  section: "times" | "discounts" | "payment";
  /** Auto-generated summary of what changed (e.g., `"Total: $120.00 → $100.00"`). */
  summary: string;
  /** Quick-pick reason (e.g., `"Customer called to change"`). */
  reason?: string;
  /** Optional customer-visible note shown in Customer "My Orders". */
  publicNote?: string;
  /** INTERNAL ONLY — personal admin note (never shown to customer or receipt). */
  privateNote?: string;
}

/** Firestore order document model stored in the `orders` collection. */
export interface Order {
  id: string;
  /** Persistent human-friendly order number saved on every created order (e.g. `LC-A1B2C3D4`). */
  orderNumber?: string;
  /** Links to either the customer's Firestore document ID or their Auth UID (legacy). */
  customerId: string;
  customerName: string;
  /** Optional contact email captured during public checkout. */
  customerEmail?: string;
  customerPhone: string;
  /** Date-only fallback (`YYYY-MM-DD`) derived from delivery or order date. */
  eventDate: string;
  orderDateTime?: string | null;
  deliveryDateTime?: string | null;
  acceptedAt?: string | null;
  /** Presence of this timestamp locks the order against customer self-cancellation. */
  gotGroceriesAt?: string | null;
  inProgressAt?: string | null;
  completedAt?: string | null;
  cancelledAt?: string | null;
  fulfillmentType: FulfillmentType;
  deliveryAddressLabel?: string;
  deliveryAddress?: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotalAmount?: number;
  /** Optional delivery fee ($) applied on delivery orders. */
  deliveryFee?: number;
  /** Optional sales tax ($) applied when `taxRatePercent > 0`. */
  taxAmount?: number;
  orderDiscount?: number; // flat discount ($) on the final order
  orderDiscountNote?: string; // INTERNAL ONLY, never shown on receipt
  totalAmount: number;
  paymentStatus?: PaymentStatus;
  depositAmount?: number;
  paymentMethod?: PaymentMethod;
  /** Customer-visible notes printed on the invoice/receipt. */
  notes?: string;
  /** Optional customer-chosen spice/hotness preference (e.g., Mild, Medium, Hot). */
  spiceLevel?: string;
  /** When true, customer online self-cancellation is paused by the admin. */
  customerCancelPaused?: boolean;
  /** Optional customer-visible reason shown when online cancellation is paused. */
  customerCancelPausedNote?: string;
  /** True when the customer has requested cancellation on an accepted order (pending admin approval). */
  cancelRequested?: boolean;
  /** Local timestamp when the customer submitted the cancellation request. */
  cancelRequestedAt?: string | null;
  /** Optional reason provided by the customer when requesting cancellation. */
  cancelRequestReason?: string;
  /** True when the admin declined the customer's latest cancellation request. */
  cancelRequestDeclined?: boolean;
  /** Local timestamp when the admin declined the cancellation request. */
  cancelRequestDeclinedAt?: string | null;
  /** Optional customer-visible message explaining why the cancel request was declined. */
  cancelRequestDeclineMessage?: string;
  cancelledByAdminOverride?: boolean;
  depositForfeited?: boolean;
  cancelReason?: string;
  /** INTERNAL ONLY — personal admin note on a cancelled order (never shown in customer UI or receipts). */
  adminCancelNote?: string;
  /** Chronological record of admin edits to times, discounts, or payments. */
  changeLog?: OrderChangeEntry[];
  createdAt?: unknown;
}
