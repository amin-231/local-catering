/**
 * Shared order status metadata, sorting logic, and payment display helpers.
 * Used across Admin Orders, Admin Customers, and Customer Account views.
 */
import { getSortTimestamp } from "./dateUtils";
import type {
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from "../types/order";

/** UI metadata describing an order status option and its badge styling. */
export interface OrderStatusMeta {
  value: OrderStatus;
  label: string;
  badgeClass: string;
}

/** Ordered list of all lifecycle statuses for admin dropdowns and filter tabs. */
export const ORDER_STATUS_OPTIONS: OrderStatusMeta[] = [
  {
    value: "not_yet_accepted",
    label: "Not Yet Accepted",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  {
    value: "accepted",
    label: "Accepted",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  {
    value: "got_groceries",
    label: "Got Needed Groceries",
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
  },
  {
    value: "in_progress",
    label: "In Process",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
  },
  {
    value: "completed",
    label: "Completed",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    value: "cancelled",
    label: "Cancelled",
    badgeClass: "bg-red-50 text-red-700 border-red-200",
  },
];

/** Keyed lookup map derived from `ORDER_STATUS_OPTIONS` for fast badge rendering. */
export const ORDER_STATUS_META: Record<OrderStatus, OrderStatusMeta> =
  Object.fromEntries(ORDER_STATUS_OPTIONS.map((opt) => [opt.value, opt])) as Record<
    OrderStatus,
    OrderStatusMeta
  >;

/** Customer-facing labels override a couple of internal kitchen status names. */
export const CUSTOMER_ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; className: string }
> = {
  not_yet_accepted: {
    label: "Pending Confirmation",
    className: ORDER_STATUS_META.not_yet_accepted.badgeClass,
  },
  accepted: {
    label: ORDER_STATUS_META.accepted.label,
    className: ORDER_STATUS_META.accepted.badgeClass,
  },
  got_groceries: {
    label: "Preparing (Groceries Purchased)",
    className: ORDER_STATUS_META.got_groceries.badgeClass,
  },
  in_progress: {
    label: ORDER_STATUS_META.in_progress.label,
    className: ORDER_STATUS_META.in_progress.badgeClass,
  },
  completed: {
    label: ORDER_STATUS_META.completed.label,
    className: ORDER_STATUS_META.completed.badgeClass,
  },
  cancelled: {
    label: ORDER_STATUS_META.cancelled.label,
    className: ORDER_STATUS_META.cancelled.badgeClass,
  },
};

/** Generates the persistent order number saved on every new order (e.g. `LC-A1B2C3D4`). */
export const generateOrderNumber = (orderId: string): string =>
  `LC-${orderId.slice(0, 8).toUpperCase()}`;

/** Returns the order's stored `orderNumber`, falling back to its document ID prefix. */
export const getOrderNumber = (
  order: Pick<Order, "id" | "orderNumber">,
): string => order.orderNumber || generateOrderNumber(order.id);

/**
 * Matches a search query against an order's stored `orderNumber` or full ID,
 * ignoring case, whitespace, and an optional leading `#` (e.g. `"#LC-A1B2"`, `"a1b2"`).
 */
export const matchesOrderNumber = (
  order: Pick<Order, "id" | "orderNumber">,
  query: string,
): boolean => {
  const normalized = query.trim().replace(/^#+/, "").toLowerCase();
  if (!normalized) return false;
  const orderNumber = getOrderNumber(order).toLowerCase();
  return (
    orderNumber.includes(normalized) ||
    order.id.toLowerCase().includes(normalized)
  );
};

/** Returns true for terminal statuses that should appear below active orders. */
export const isBottomOrder = (status: OrderStatus): boolean =>
  status === "completed" || status === "cancelled";

/** Computes the sort timestamp prioritizing scheduled delivery/pick-up time. */
export const getOrderSortTime = (order: Order): number => {
  const raw = order.deliveryDateTime || order.orderDateTime || order.eventDate;
  return getSortTimestamp(raw);
};

/**
 * Active orders sort soonest-first (upcoming deliveries at top);
 * completed and cancelled orders sink to the bottom, newest-first.
 */
export const sortOrders = (orders: Order[]): Order[] =>
  [...orders].sort((a, b) => {
    const aBottom = isBottomOrder(a.status);
    const bBottom = isBottomOrder(b.status);
    if (aBottom && !bBottom) return 1;
    if (!aBottom && bBottom) return -1;

    const timeA = getOrderSortTime(a);
    const timeB = getOrderSortTime(b);
    return aBottom ? timeB - timeA : timeA - timeB;
  });

/** Single source of truth for supported payment methods and display labels. */
export const PAYMENT_METHOD_OPTIONS: { value: PaymentMethod; label: string }[] = [
  { value: "zelle", label: "Zelle" },
  { value: "cash", label: "Cash" },
  { value: "venmo", label: "Venmo" },
  { value: "check", label: "Check" },
  { value: "credit_card", label: "Credit Card" },
  { value: "debit_card", label: "Debit Card" },
  { value: "other", label: "Other" },
];

/** Ordered list of all supported payment method codes. */
export const ALL_PAYMENT_METHODS: PaymentMethod[] = PAYMENT_METHOD_OPTIONS.map(
  (opt) => opt.value,
);

/** Keyed lookup map derived from `PAYMENT_METHOD_OPTIONS`. */
export const PAYMENT_METHOD_LABELS: Record<string, string> = Object.fromEntries(
  PAYMENT_METHOD_OPTIONS.map((opt) => [opt.value, opt.label]),
);

/** Formats a stored payment method code (e.g., `"credit_card"` -> `"Credit Card"`). */
export const formatPaymentMethodLabel = (method?: string): string => {
  if (!method) return "Zelle";
  return PAYMENT_METHOD_LABELS[method] || method;
};

/** Returns the deposit value shown in disabled/enabled payment inputs for consistency. */
export const getDisplayedDeposit = (
  paymentStatus: PaymentStatus,
  totalAmount: number,
  rawDeposit: string,
): string => {
  if (paymentStatus === "paid") return totalAmount.toFixed(2);
  if (paymentStatus === "unpaid") return "0.00";
  return rawDeposit;
};

/**
 * Derives subtotal, order-level discount, delivery fee, tax, paid deposit,
 * and remaining balance.
 * Orders marked `"paid"` treat the full `totalAmount` as paid regardless of stored deposit.
 */
export const getOrderTotals = (order: Order) => {
  const subtotal =
    order.subtotalAmount ??
    order.items.reduce((sum, item) => sum + item.lineTotal, 0);
  const finalDiscount = order.orderDiscount ?? 0;
  const deliveryFee = order.deliveryFee ?? 0;
  const taxAmount = order.taxAmount ?? 0;
  const depositPaid =
    order.paymentStatus === "paid"
      ? order.totalAmount
      : order.paymentStatus === "unpaid"
        ? 0
        : Math.min(order.totalAmount, Math.max(0, order.depositAmount ?? 0));
  const remainingBalance =
    order.status === "cancelled"
      ? 0
      : Math.max(0, order.totalAmount - depositPaid);

  return {
    subtotal,
    finalDiscount,
    deliveryFee,
    taxAmount,
    depositPaid,
    remainingBalance,
  };
};
