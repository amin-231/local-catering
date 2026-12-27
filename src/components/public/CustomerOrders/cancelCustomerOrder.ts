/**
 * @fileoverview Atomic customer cancellation helpers implementing the Hybrid
 * Approval flow:
 * - `not_yet_accepted` eligible orders → instant cancel (`cancelCustomerOrder`).
 * - `accepted` eligible orders → request cancellation for admin approval
 *   (`requestCustomerCancellation` / `withdrawCustomerCancelRequest`).
 *
 * All user confirmations stay outside `runTransaction()`, and eligibility is
 * always re-checked against the latest Firestore document inside the transaction.
 */
import { doc, runTransaction } from "firebase/firestore";
import { getCustomerCancelEligibility } from "../../../lib/cancelPolicy";
import { getNowLocalDateTime } from "../../../lib/dateUtils";
import { db } from "../../../lib/firebase";
import { getOrderNumber } from "../../../lib/orderMeta";
import type { Order } from "../../../types/order";
import type { CancelPolicySettings } from "../../../types/settings";

const NOT_ELIGIBLE_ERROR = "SELF_CANCEL_NOT_ELIGIBLE";
const STATUS_CHANGED_TO_ACCEPTED = "STATUS_CHANGED_TO_ACCEPTED";
const ALREADY_REQUESTED_ERROR = "ALREADY_CANCEL_REQUESTED";

function handleCancelError(err: unknown, fallbackMessage: string) {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code)
      : "";
  if (code === "permission-denied") {
    alert(
      "Online cancellation was blocked for this order. Please call us directly to cancel.",
    );
    return;
  }
  console.error("Customer cancellation error:", err);
  alert(fallbackMessage);
}

/**
 * Cancels an unaccepted (`not_yet_accepted`) eligible order immediately.
 * If the order was accepted concurrently in another tab, aborts and tells the
 * customer to submit a cancellation request instead.
 */
export async function cancelCustomerOrder(
  order: Order,
  policy?: CancelPolicySettings,
  reason = "",
): Promise<boolean> {
  const initialEligibility = getCustomerCancelEligibility(
    order,
    new Date(),
    policy,
  );
  if (initialEligibility.mode !== "instant") {
    alert(
      initialEligibility.mode === "request"
        ? "This order has already been accepted. Please use Request Cancellation instead."
        : `This order can no longer be cancelled online:\n\n- ${initialEligibility.reasons.join("\n- ")}\n\nPlease call us directly to cancel.`,
    );
    return false;
  }

  const orderRef = doc(db, "orders", order.id);
  const nowLocal = getNowLocalDateTime();
  const trimmedReason = reason.trim();
  const cancelReason = trimmedReason
    ? `Cancelled online by customer: ${trimmedReason}`
    : "Cancelled online by customer.";

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(orderRef);
      if (!snap.exists()) throw new Error(NOT_ELIGIBLE_ERROR);

      const latest: Order = {
        id: snap.id,
        ...(snap.data() as Omit<Order, "id">),
      };
      const latestEligibility = getCustomerCancelEligibility(
        latest,
        new Date(),
        policy,
      );

      if (latestEligibility.mode === "request") {
        throw new Error(STATUS_CHANGED_TO_ACCEPTED);
      }
      if (latestEligibility.mode !== "instant") {
        throw new Error(NOT_ELIGIBLE_ERROR);
      }

      tx.update(orderRef, {
        status: "cancelled",
        cancelledAt: nowLocal,
        cancelledByAdminOverride: false,
        depositForfeited: false,
        cancelReason,
      });
    });
    return true;
  } catch (err) {
    if (err instanceof Error && err.message === STATUS_CHANGED_TO_ACCEPTED) {
      alert(
        "Your order was just accepted! Please refresh/check the updated card and submit a Cancellation Request instead.",
      );
      return false;
    }
    if (err instanceof Error && err.message === NOT_ELIGIBLE_ERROR) {
      alert(
        "This order was just updated and can no longer be cancelled online. Please call us directly to make changes.",
      );
      return false;
    }
    handleCancelError(
      err,
      "Could not cancel your order right now. Please try again or call us directly.",
    );
    return false;
  }
}

/**
 * Submits a cancellation request for an eligible `accepted` order.
 * The order stays active until the admin approves or declines the request.
 */
export async function requestCustomerCancellation(
  order: Order,
  reason: string,
  policy?: CancelPolicySettings,
): Promise<boolean> {
  const initialEligibility = getCustomerCancelEligibility(
    order,
    new Date(),
    policy,
  );
  if (initialEligibility.mode !== "request") {
    alert(
      `Online cancellation request is not available for this order:\n\n- ${initialEligibility.reasons.join("\n- ")}\n\nPlease call us directly.`,
    );
    return false;
  }

  const orderRef = doc(db, "orders", order.id);
  const nowLocal = getNowLocalDateTime();
  const trimmedReason = reason.trim();

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(orderRef);
      if (!snap.exists()) throw new Error(NOT_ELIGIBLE_ERROR);

      const latest: Order = {
        id: snap.id,
        ...(snap.data() as Omit<Order, "id">),
      };
      const latestEligibility = getCustomerCancelEligibility(
        latest,
        new Date(),
        policy,
      );

      if (latestEligibility.mode !== "request") {
        throw new Error(NOT_ELIGIBLE_ERROR);
      }
      if (latest.cancelRequested) {
        throw new Error(ALREADY_REQUESTED_ERROR);
      }

      tx.update(orderRef, {
        cancelRequested: true,
        cancelRequestedAt: nowLocal,
        cancelRequestReason: trimmedReason,
      });
    });
    return true;
  } catch (err) {
    if (err instanceof Error && err.message === ALREADY_REQUESTED_ERROR) {
      alert("A cancellation request is already pending for this order.");
      return true;
    }
    if (err instanceof Error && err.message === NOT_ELIGIBLE_ERROR) {
      alert(
        "This order was just updated and can no longer receive an online cancel request. Please call us directly.",
      );
      return false;
    }
    handleCancelError(
      err,
      "Could not submit your cancellation request right now. Please try again or call us directly.",
    );
    return false;
  }
}

/**
 * Lets a customer withdraw a pending cancellation request on an accepted order
 * if they decide to keep their booking before the admin responds.
 */
export async function withdrawCustomerCancelRequest(
  order: Order,
): Promise<boolean> {
  const confirmed = confirm(
    `Withdraw your cancellation request and keep Order #${getOrderNumber(order)}?`,
  );
  if (!confirmed) return false;

  const orderRef = doc(db, "orders", order.id);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(orderRef);
      if (!snap.exists()) throw new Error(NOT_ELIGIBLE_ERROR);

      const latest = snap.data() as Omit<Order, "id">;
      if (latest.status !== "accepted" || !latest.cancelRequested) {
        throw new Error(NOT_ELIGIBLE_ERROR);
      }

      tx.update(orderRef, {
        cancelRequested: false,
        cancelRequestedAt: null,
        cancelRequestReason: "",
      });
    });
    return true;
  } catch (err) {
    if (err instanceof Error && err.message === NOT_ELIGIBLE_ERROR) {
      alert(
        "This order was already updated. Please refresh to see the latest status.",
      );
      return false;
    }
    handleCancelError(
      err,
      "Could not withdraw your request right now. Please try again or call us directly.",
    );
    return false;
  }
}
