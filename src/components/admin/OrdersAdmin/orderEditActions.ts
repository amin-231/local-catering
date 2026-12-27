/**
 * @file Atomic Firestore write actions for editing order timestamps, payments,
 * line items, and discounts, with structured `changeLog` history entries.
 */
import { doc, runTransaction } from "firebase/firestore";
import { db } from "../../../lib/firebase";
import { formatPaymentMethodLabel } from "../../../lib/orderMeta";
import {
  computeDiscountedTaxableSubtotal,
  roundMoney,
} from "../../../lib/siteSettings";
import type {
  Order,
  OrderChangeEntry,
  OrderItem,
  PaymentMethod,
  PaymentStatus,
} from "../../../types/order";
import type { OperationsSettings } from "../../../types/settings";
import { getNowLocalDateTime } from "./orderUtils";

/** Manual timestamp values submitted from `EditTimesForm`. */
export interface OrderTimesInput {
  orderDateTime: string;
  acceptedAt: string;
  gotGroceriesAt: string;
  inProgressAt: string;
  completedAt: string;
  deliveryDateTime: string;
}

/** Optional change-log metadata attached when an admin edits an existing order. */
export interface OrderChangeMeta {
  reason?: string;
  publicNote?: string;
  privateNote?: string;
}

/** Builds a clean `OrderChangeEntry` only when the admin wants a recorded change. */
function buildChangeEntry(
  section: OrderChangeEntry["section"],
  summary: string,
  meta?: OrderChangeMeta,
): OrderChangeEntry {
  const reason = meta?.reason?.trim();
  const publicNote = meta?.publicNote?.trim();
  const privateNote = meta?.privateNote?.trim();
  return {
    id: `chg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: getNowLocalDateTime(),
    section,
    summary,
    ...(reason ? { reason } : {}),
    ...(publicNote ? { publicNote } : {}),
    ...(privateNote ? { privateNote } : {}),
  };
}

/**
 * Atomically updates an order's lifecycle and delivery/pick-up timestamps, syncing
 * `eventDate` to the date portion of `deliveryDateTime` (or `orderDateTime`).
 */
export async function saveOrderTimes(
  order: Order,
  times: OrderTimesInput,
  changeMeta?: OrderChangeMeta,
) {
  const eventDatePart = times.deliveryDateTime
    ? times.deliveryDateTime.slice(0, 10)
    : times.orderDateTime
      ? times.orderDateTime.slice(0, 10)
      : order.eventDate;

  const orderRef = doc(db, "orders", order.id);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(orderRef);
    if (!snap.exists()) return;
    const latest = snap.data() as Omit<Order, "id">;
    const prevDelivery = latest.deliveryDateTime || latest.eventDate || "unset";
    const nextDelivery = times.deliveryDateTime || eventDatePart || "unset";
    const summary =
      prevDelivery !== nextDelivery
        ? `Schedule updated: ${prevDelivery} → ${nextDelivery}`
        : "Order timestamps updated";
    const nextLog = [
      ...(latest.changeLog || []),
      buildChangeEntry("times", summary, changeMeta),
    ];

    tx.update(orderRef, {
      eventDate: eventDatePart,
      orderDateTime: times.orderDateTime || null,
      acceptedAt: times.acceptedAt || null,
      gotGroceriesAt: times.gotGroceriesAt || null,
      inProgressAt: times.inProgressAt || null,
      completedAt: times.completedAt || null,
      deliveryDateTime: times.deliveryDateTime || null,
      changeLog: nextLog,
    });
  });
}

/**
 * Atomically persists payment status, method, and clamped deposit amount.
 * Uses the latest Firestore `totalAmount` so concurrent discount edits stay consistent.
 */
export async function saveOrderPayment(
  order: Order,
  paymentStatus: PaymentStatus,
  depositAmount: string,
  paymentMethod: PaymentMethod,
  changeMeta?: OrderChangeMeta,
) {
  const parsedDeposit = depositAmount.trim() ? parseFloat(depositAmount) : 0;
  const orderRef = doc(db, "orders", order.id);

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(orderRef);
    if (!snap.exists()) return;
    const latest = snap.data() as Omit<Order, "id">;
    const nextDeposit =
      paymentStatus === "paid"
        ? latest.totalAmount
        : paymentStatus === "unpaid"
          ? 0
          : Number.isNaN(parsedDeposit)
            ? 0
            : Math.max(0, parsedDeposit);
    const summary = `Payment: ${latest.paymentStatus || "unpaid"} → ${paymentStatus} ($${nextDeposit.toFixed(2)} via ${formatPaymentMethodLabel(paymentMethod)})`;
    const nextLog = [
      ...(latest.changeLog || []),
      buildChangeEntry("payment", summary, changeMeta),
    ];

    tx.update(orderRef, {
      paymentStatus,
      depositAmount: nextDeposit,
      paymentMethod,
      changeLog: nextLog,
    });
  });
}

/** Builds a concise human-readable diff covering items, quantities, tags, spice, discounts, and totals. */
function summarizeOrderItemsDiff(
  prevItems: OrderItem[],
  nextItems: OrderItem[],
  prevDiscount: number,
  nextDiscount: number,
  prevTotal: number,
  nextTotal: number,
): string {
  const parts: string[] = [];
  const prevByKey = new Map<string, OrderItem>();
  prevItems.forEach((item, idx) =>
    prevByKey.set(`${item.menuItemId || item.name}#${idx}`, item),
  );
  const usedPrevKeys = new Set<string>();

  for (const nextItem of nextItems) {
    // Match by menuItemId (first unused occurrence) or name.
    const matchEntry = Array.from(prevByKey.entries()).find(
      ([key, p]) =>
        !usedPrevKeys.has(key) &&
        ((p.menuItemId && p.menuItemId === nextItem.menuItemId) ||
          p.name === nextItem.name),
    );
    if (!matchEntry) {
      parts.push(`Added: ${nextItem.name} ×${nextItem.quantity}`);
      continue;
    }
    const [key, prevItem] = matchEntry;
    usedPrevKeys.add(key);

    if (prevItem.quantity !== nextItem.quantity) {
      parts.push(
        `Qty: ${nextItem.name} ${prevItem.quantity} → ${nextItem.quantity}`,
      );
    }
    const prevTags = [...(prevItem.selectedOptionalTags || [])]
      .sort()
      .join(", ");
    const nextTags = [...(nextItem.selectedOptionalTags || [])]
      .sort()
      .join(", ");
    if (prevTags !== nextTags) {
      parts.push(
        `Tags on ${nextItem.name}: ${prevTags || "none"} → ${nextTags || "none"}`,
      );
    }
    const prevSpice = prevItem.spiceLevel || "";
    const nextSpice = nextItem.spiceLevel || "";
    if (prevSpice !== nextSpice) {
      parts.push(
        `Spice on ${nextItem.name}: ${prevSpice || "default"} → ${nextSpice || "default"}`,
      );
    }
    const prevItemDisc = prevItem.itemDiscount ?? 0;
    const nextItemDisc = nextItem.itemDiscount ?? 0;
    if (Math.abs(prevItemDisc - nextItemDisc) >= 0.01) {
      parts.push(
        `Item disc on ${nextItem.name}: $${prevItemDisc.toFixed(2)} → $${nextItemDisc.toFixed(2)}`,
      );
    }
  }

  for (const [key, prevItem] of prevByKey.entries()) {
    if (!usedPrevKeys.has(key)) {
      parts.push(`Removed: ${prevItem.name} ×${prevItem.quantity}`);
    }
  }

  if (Math.abs(prevDiscount - nextDiscount) >= 0.01) {
    parts.push(
      `Order discount: $${prevDiscount.toFixed(2)} → $${nextDiscount.toFixed(2)}`,
    );
  }
  if (Math.abs(prevTotal - nextTotal) >= 0.01) {
    parts.push(`Total: $${prevTotal.toFixed(2)} → $${nextTotal.toFixed(2)}`);
  }

  return parts.length > 0 ? parts.join("; ") : "Items / discounts reviewed";
}

/**
 * Atomically saves per-item edits (quantities, optional tags, spice, discounts)
 * Prompts outside the transaction if a partial deposit exceeds the new total, then
 * re-checks latest `paymentStatus` / `depositAmount` inside `runTransaction`.
 *
 * @returns `true` if saved, `false` if cancelled by the user.
 */
/** Computes updated sales tax when editing a taxed order, preserving tax-exempt ($0) orders. */
function computeEditedOrderTax(
  items: OrderItem[],
  newSubtotal: number,
  finalDisc: number,
  deliveryFee: number,
  existingTaxAmount: number,
  taxOps?: OperationsSettings,
): number {
  if (!taxOps || taxOps.taxRatePercent <= 0 || existingTaxAmount <= 0) {
    return existingTaxAmount;
  }
  const discountedSubtotal = Math.max(0, newSubtotal - finalDisc);
  const discountedTaxableSubtotal = computeDiscountedTaxableSubtotal(
    items,
    newSubtotal,
    finalDisc,
  );
  const baseTaxable =
    taxOps.taxAppliesTo === "all_items"
      ? discountedSubtotal
      : discountedTaxableSubtotal;
  const taxableTotal = baseTaxable + (taxOps.taxDeliveryFee ? deliveryFee : 0);
  return roundMoney(taxableTotal * (taxOps.taxRatePercent / 100));
}

export async function saveOrderDiscounts(
  order: Order,
  items: OrderItem[],
  orderDiscount: string,
  orderDiscountNote: string,
  changeMeta?: OrderChangeMeta,
  taxOps?: OperationsSettings,
): Promise<boolean> {
  const newSubtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const finalDisc = orderDiscount.trim()
    ? Math.max(0, parseFloat(orderDiscount) || 0)
    : 0;
  const previewTax = computeEditedOrderTax(
    items,
    newSubtotal,
    finalDisc,
    order.deliveryFee ?? 0,
    order.taxAmount ?? 0,
    taxOps,
  );
  const newTotal = Math.max(
    0,
    roundMoney(newSubtotal - finalDisc + (order.deliveryFee ?? 0) + previewTax),
  );

  let confirmCap = false;
  if (
    order.paymentStatus === "deposit_paid" &&
    (order.depositAmount ?? 0) > newTotal
  ) {
    confirmCap = confirm(
      `The existing deposit ($${(order.depositAmount ?? 0).toFixed(2)}) is higher than the new discounted total ($${newTotal.toFixed(2)}).\n\nClick OK to mark this order as Paid in Full ($${newTotal.toFixed(2)}), or Cancel to go back and adjust the discount/payment first.`,
    );
    if (!confirmCap) return false;
  }

  const orderRef = doc(db, "orders", order.id);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(orderRef);
      if (!snap.exists()) return;
      const latest = snap.data() as Omit<Order, "id">;
      const txTax = computeEditedOrderTax(
        items,
        newSubtotal,
        finalDisc,
        latest.deliveryFee ?? 0,
        latest.taxAmount ?? 0,
        taxOps,
      );
      const txTotal = Math.max(
        0,
        roundMoney(newSubtotal - finalDisc + (latest.deliveryFee ?? 0) + txTax),
      );

      const summary = summarizeOrderItemsDiff(
        latest.items || [],
        items,
        latest.orderDiscount ?? 0,
        finalDisc,
        latest.totalAmount,
        txTotal,
      );
      const updates: Record<string, unknown> = {
        items,
        subtotalAmount: newSubtotal,
        orderDiscount: finalDisc,
        orderDiscountNote: orderDiscountNote.trim(),
        taxAmount: txTax,
        totalAmount: txTotal,
        changeLog: [
          ...(latest.changeLog || []),
          buildChangeEntry("discounts", summary, changeMeta),
        ],
      };

      if (latest.paymentStatus === "paid") {
        updates.depositAmount = txTotal;
      } else if (
        latest.paymentStatus === "deposit_paid" &&
        (latest.depositAmount ?? 0) > txTotal
      ) {
        if (!confirmCap) {
          // A concurrent deposit was recorded in another tab; abort so the admin can review it.
          throw new Error("OVERPAYMENT_RACE");
        }
        updates.paymentStatus = "paid";
        updates.depositAmount = txTotal;
      }

      tx.update(orderRef, updates);
    });
    return true;
  } catch (err) {
    if (err instanceof Error && err.message === "OVERPAYMENT_RACE") {
      alert(
        "A deposit was recorded on this order in another tab that exceeds the new total. Please review and save again.",
      );
      return false;
    }
    throw err;
  }
}

