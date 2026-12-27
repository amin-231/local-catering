/**
 * @fileoverview Date formatting, order date extraction, and CSV export helpers
 * shared across the admin Prep & Dates page.
 */
import { formatDateTime } from "../../../lib/dateUtils";
import { getOrderNumber, getOrderTotals, ORDER_STATUS_META } from "../../../lib/orderMeta";
import {
  formatLocalYmd as toYMD,
  getOrderDateYmd as getOrderDateYMD,
} from "../../../lib/scheduleOverrides";
import type { Order } from "../../../types/order";

export type DatePreset = "upcoming" | "today" | "tomorrow" | "weekend" | "custom";
export { getOrderDateYMD, toYMD };

const csvEscape = (value: unknown): string => {
  const str = String(value ?? "");
  return `"${str.replace(/"/g, '""')}"`;
};

/** Triggers a browser download of all provided orders as a UTF-8 CSV file. */
export function exportOrdersToCsv(orders: Order[], filename: string) {
  const headers = [
    "Order Number",
    "Status",
    "Event Date/Time",
    "Fulfillment",
    "Customer Name",
    "Phone",
    "Email",
    "Address Label",
    "Delivery Address",
    "Items",
    "Subtotal",
    "Order Discount",
    "Internal Discount Note",
    "Total",
    "Payment Status",
    "Paid / Deposit",
    "Balance Due",
    "Payment Method",
    "Order Notes",
  ];

  const rows = orders.map((order) => {
    const { subtotal, finalDiscount, depositPaid, remainingBalance } =
      getOrderTotals(order);
    const itemsText = order.items
      .map((i) => `${i.name} x${i.quantity} (${i.priceUnit})`)
      .join("; ");

    return [
      getOrderNumber(order),
      ORDER_STATUS_META[order.status]?.label || order.status,
      formatDateTime(order.deliveryDateTime || order.eventDate) ||
        order.eventDate,
      order.fulfillmentType,
      order.customerName,
      order.customerPhone,
      order.customerEmail || "",
      order.deliveryAddressLabel || "",
      order.deliveryAddress || "",
      itemsText,
      subtotal.toFixed(2),
      finalDiscount.toFixed(2),
      order.orderDiscountNote || "",
      order.totalAmount.toFixed(2),
      order.paymentStatus || "unpaid",
      depositPaid.toFixed(2),
      remainingBalance.toFixed(2),
      order.paymentMethod || "",
      order.notes || "",
    ]
      .map(csvEscape)
      .join(",");
  });

  const csvContent = [headers.map(csvEscape).join(","), ...rows].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
