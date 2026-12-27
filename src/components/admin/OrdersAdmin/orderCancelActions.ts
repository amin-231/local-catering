/**
 * @file Atomic Firestore write actions for order cancellations, cancel-request
 * approvals/declines, self-cancel pauses, private cancel notes, and deletion.
 */
import { deleteDoc, doc, runTransaction, updateDoc } from "firebase/firestore";
import { db } from "../../../lib/firebase";
import type { Order } from "../../../types/order";
import type { CancelPolicySettings } from "../../../types/settings";
import {
  getCustomerCancelEligibility,
  getNowLocalDateTime,
  getOrderNumber,
  isGroceriesLocked,
} from "./orderUtils";

export interface CancelOrderOptions {
  /** Optional customer-visible message saved to `cancelReason`. */
  customerMessage?: string;
  /** Optional private admin-only note saved to `adminCancelNote` (never shown on receipt or customer UI). */
  adminNote?: string;
  /** Whether to keep an existing deposit as non-refundable (applies when groceries are locked). */
  forfeitDeposit?: boolean;
}

/**
 * Atomically cancels an order using values collected from `CancelOrderPanel`
 * (no blocking browser `confirm()` prompts when options are provided).
 */
export async function cancelOrder(
  order: Order,
  policy?: CancelPolicySettings,
  options?: CancelOrderOptions,
): Promise<boolean> {
  const eligibility = getCustomerCancelEligibility(order, new Date(), policy);
  const locked = eligibility.isGroceriesLocked;
  const hasDeposit = (order.depositAmount ?? 0) > 0;
  let forfeit = Boolean(options?.forfeitDeposit);

  if (!options) {
    const orderLabel = `#${getOrderNumber(order)}`;
    if (locked) {
      const warningMessage = hasDeposit
        ? `ADMIN OVERRIDE: Groceries/materials have already been purchased for ${orderLabel} ("${order.customerName}").\n\nProceed with cancelling this order?`
        : `ADMIN OVERRIDE: Groceries/materials have already been purchased for ${orderLabel} ("${order.customerName}"), and NO ADVANCE DEPOSIT is on file.\n\nProceed with cancelling this order?`;
      if (!confirm(warningMessage)) return false;
      forfeit = hasDeposit
        ? confirm(
            `Should the $${(order.depositAmount ?? 0).toFixed(2)} deposit for ${orderLabel} be marked as NON-REFUNDABLE (kept)?\n\nClick OK to keep deposit, or Cancel to mark as refunded.`,
          )
        : false;
    } else if (!confirm(`Cancel order ${orderLabel} for "${order.customerName}"?`)) {
      return false;
    }
  }

  const orderRef = doc(db, "orders", order.id);
  const nowLocal = getNowLocalDateTime();
  const customCustomerMessage = options?.customerMessage?.trim() || "";
  const privateAdminNote = options?.adminNote?.trim() || "";

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(orderRef);
      if (!snap.exists()) return;
      const latest = { id: snap.id, ...(snap.data() as Omit<Order, "id">) };

      // If another tab moved the order past groceries while the dialog was open, abort.
      if (!locked && isGroceriesLocked(latest)) {
        throw new Error("CANCEL_LOCKED_RACE");
      }

      const latestHasDeposit = (latest.depositAmount ?? 0) > 0;
      const defaultReason = locked
        ? latestHasDeposit
          ? "Admin override cancellation after groceries/materials were purchased."
          : "Admin override cancellation after groceries/materials were purchased (no advance deposit paid)."
        : latest.cancelRequested
          ? latest.cancelRequestReason?.trim()
            ? `Customer cancellation request approved: ${latest.cancelRequestReason.trim()}`
            : "Customer cancellation request approved."
          : "Cancelled before groceries were purchased.";

      tx.update(orderRef, {
        status: "cancelled",
        cancelledAt: nowLocal,
        cancelledByAdminOverride: locked,
        depositForfeited: locked && latestHasDeposit ? forfeit : false,
        cancelRequested: false,
        cancelRequestedAt: null,
        cancelRequestReason: "",
        cancelRequestDeclined: false,
        cancelRequestDeclinedAt: null,
        cancelRequestDeclineMessage: "",
        cancelReason: customCustomerMessage || defaultReason,
        ...(privateAdminNote ? { adminCancelNote: privateAdminNote } : {}),
      });
    });
    return true;
  } catch (err) {
    if (err instanceof Error && err.message === "CANCEL_LOCKED_RACE") {
      alert(
        "This order was updated to 'Got Needed Groceries' in another tab. Please click Admin Cancel to confirm.",
      );
      return false;
    }
    throw err;
  }
}


/**
 * Atomically pauses or re-enables online customer self-cancellation for an
 * active pre-groceries order, with an optional customer-visible reason.
 */
export async function updateCustomerCancelPause(
  order: Order,
  paused: boolean,
  note: string,
): Promise<boolean> {
  const orderRef = doc(db, "orders", order.id);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(orderRef);
      if (!snap.exists()) return;
      const latest = { id: snap.id, ...(snap.data() as Omit<Order, "id">) };

      if (latest.status === "cancelled" || latest.status === "completed") {
        throw new Error("ORDER_CLOSED");
      }
      if (isGroceriesLocked(latest)) {
        throw new Error("ORDER_GROCERIES_LOCKED");
      }

      tx.update(orderRef, {
        customerCancelPaused: paused,
        customerCancelPausedNote: paused ? note.trim() : "",
      });
    });
    return true;
  } catch (err) {
    if (err instanceof Error && err.message === "ORDER_CLOSED") {
      alert("This order is already closed and cannot be updated.");
      return false;
    }
    if (err instanceof Error && err.message === "ORDER_GROCERIES_LOCKED") {
      alert(
        "Groceries/materials have already been purchased for this order, so online cancellation is already locked.",
      );
      return false;
    }
    throw err;
  }
}

/**
 * Declines a customer's pending cancellation request and keeps the order active,
 * optionally sending a customer-visible explanation message.
 */
export async function declineCancelRequest(
  order: Order,
  declineMessage = "",
): Promise<boolean> {
  const orderRef = doc(db, "orders", order.id);
  const nowLocal = getNowLocalDateTime();
  const trimmedMessage = declineMessage.trim();

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(orderRef);
      if (!snap.exists()) return;
      const latest = snap.data() as Omit<Order, "id">;
      if (latest.status === "cancelled" || latest.status === "completed") {
        throw new Error("ORDER_CLOSED");
      }
      tx.update(orderRef, {
        cancelRequested: false,
        cancelRequestedAt: null,
        cancelRequestReason: "",
        cancelRequestDeclined: true,
        cancelRequestDeclinedAt: nowLocal,
        cancelRequestDeclineMessage: trimmedMessage,
      });
    });
    return true;
  } catch (err) {
    if (err instanceof Error && err.message === "ORDER_CLOSED") {
      alert("This order is already closed.");
      return false;
    }
    throw err;
  }
}

/**
 * Approves a customer's pending cancellation request, optionally attaching a
 * customer-visible message and a private admin-only note before cancelling.
 */
export async function approveCancelRequest(
  order: Order,
  options?: CancelOrderOptions,
): Promise<boolean> {
  const orderRef = doc(db, "orders", order.id);
  const nowLocal = getNowLocalDateTime();
  const customCustomerMessage = options?.customerMessage?.trim() || "";
  const privateAdminNote = options?.adminNote?.trim() || "";
  const forfeit = Boolean(options?.forfeitDeposit);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(orderRef);
      if (!snap.exists()) return;
      const latest = snap.data() as Omit<Order, "id">;
      if (latest.status === "cancelled" || latest.status === "completed") {
        throw new Error("ORDER_CLOSED");
      }

      const latestHasDeposit = (latest.depositAmount ?? 0) > 0;
      const trimmedReason = latest.cancelRequestReason?.trim();
      const defaultReason = trimmedReason
        ? `Customer cancellation request approved: ${trimmedReason}`
        : "Customer cancellation request approved.";

      tx.update(orderRef, {
        status: "cancelled",
        cancelledAt: nowLocal,
        cancelledByAdminOverride: false,
        depositForfeited: latestHasDeposit ? forfeit : false,
        cancelRequested: false,
        cancelRequestedAt: null,
        cancelRequestReason: "",
        cancelRequestDeclined: false,
        cancelRequestDeclinedAt: null,
        cancelRequestDeclineMessage: "",
        cancelReason: customCustomerMessage || defaultReason,
        ...(privateAdminNote ? { adminCancelNote: privateAdminNote } : {}),
      });
    });
    return true;
  } catch (err) {
    if (err instanceof Error && err.message === "ORDER_CLOSED") {
      alert("This order is already closed.");
      return false;
    }
    throw err;
  }
}

/**
 * Saves or clears the private admin-only note (`adminCancelNote`) on a cancelled order.
 * This note is never shown in the customer UI, receipts, or receipt emails.
 */
export async function saveAdminCancelNote(
  order: Order,
  note: string,
): Promise<void> {
  await updateDoc(doc(db, "orders", order.id), {
    adminCancelNote: note.trim(),
  });
}

/** Permanently deletes an order document after user confirmation. */
export async function deleteOrder(order: Order) {
  if (
    !confirm(
      `Delete order #${getOrderNumber(order)} for "${order.customerName}"?`,
    )
  )
    return;
  await deleteDoc(doc(db, "orders", order.id));
}
