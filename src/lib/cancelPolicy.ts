/**
 * @fileoverview Centralized customer self-cancellation policy.
 * Defines the thresholds under which a customer may cancel an order online
 * without calling the owner, and evaluates eligibility with plain-English reasons.
 */
import { parseDateSafe } from "./dateUtils";
import type { Order } from "../types/order";
import type { CancelPolicySettings } from "../types/settings";

/**
 * Default policy limits for online customer self-cancellation.
 * Used as fallback until the admin saves custom values to `siteSettings/policy`.
 */
export const CANCEL_POLICY: CancelPolicySettings = {
  /** Default scenario: no online cancellation after an order is accepted. */
  cancelMode: "before_accept_only",
  /** Orders at or above this total ($) require calling the owner to cancel. */
  maxSelfCancelTotal: 500,
  /** Orders due within this many hours are too close to the event and require a call. */
  minHoursBeforeEventForSelfCancel: 48,
};

/**
 * Online cancellation action available to the customer:
 * - `"instant"`: unaccepted eligible order (cancels immediately).
 * - `"request"`: accepted eligible order (submits a request for admin approval).
 * - `"call"`: blocked by groceries lock, pause, total, notice hours, or closed status.
 */
export type CustomerCancelMode = "instant" | "request" | "call";

export interface CancelEligibility {
  /** True when the customer can either cancel instantly or submit a cancel request online. */
  canSelfCancel: boolean;
  /** Exact action mode for the customer UI and Firestore transactions. */
  mode: CustomerCancelMode;
  /** True specifically because groceries/materials were purchased or cooking started. */
  isGroceriesLocked: boolean;
  /** True when an admin manually paused online self-cancellation for this order. */
  isPausedByAdmin: boolean;
  /** Plain-English reasons explaining why online cancellation is blocked. */
  reasons: string[];
}

const MS_PER_HOUR = 1000 * 60 * 60;

/** True when groceries/materials have already been purchased or cooking has started. */
export const isGroceriesLocked = (order: Order): boolean =>
  order.status === "got_groceries" ||
  order.status === "in_progress" ||
  Boolean(order.gotGroceriesAt);

/**
 * Evaluates whether a customer can cancel `order` online without calling.
 * Blocks large orders, short-notice orders, terminal orders, and orders where
 * groceries/materials are already purchased.
 */
export function getCustomerCancelEligibility(
  order: Order,
  now: Date = new Date(),
  policy: CancelPolicySettings = CANCEL_POLICY,
): CancelEligibility {
  const groceriesLocked = isGroceriesLocked(order);
  const pausedByAdmin = Boolean(order.customerCancelPaused);

  if (order.status === "completed" || order.status === "cancelled") {
    return {
      canSelfCancel: false,
      mode: "call",
      isGroceriesLocked: groceriesLocked,
      isPausedByAdmin: pausedByAdmin,
      reasons: ["This order is already closed."],
    };
  }

  const reasons: string[] = [];

  if (policy.cancelMode === "call_only") {
    reasons.push(
      "Online cancellation is currently turned off. Please call us directly to cancel or make changes.",
    );
  } else if (
    policy.cancelMode === "before_accept_only" &&
    order.status === "accepted"
  ) {
    reasons.push(
      "Accepted orders cannot be cancelled online. Please call us directly to cancel or make changes.",
    );
  }

  if (pausedByAdmin) {
    const customNote = order.customerCancelPausedNote?.trim();
    reasons.push(
      customNote
        ? `Online cancellation was paused by us: ${customNote} Please call us directly to cancel.`
        : "Online cancellation is paused for this order. Please call us directly to cancel.",
    );
  }

  if (groceriesLocked) {
    reasons.push(
      "Groceries and materials have already been purchased or preparation has started.",
    );
  }

  if (order.totalAmount >= policy.maxSelfCancelTotal) {
    reasons.push(
      `Large orders ($${policy.maxSelfCancelTotal.toFixed(2)}+) require calling us directly to cancel.`,
    );
  }

  const eventDate = parseDateSafe(order.deliveryDateTime || order.eventDate);
  if (eventDate) {
    const diffMs = eventDate.getTime() - now.getTime();
    const hoursOut = diffMs / MS_PER_HOUR;

    if (hoursOut < policy.minHoursBeforeEventForSelfCancel) {
      reasons.push(
        `Orders within ${policy.minHoursBeforeEventForSelfCancel} hours of pick-up/delivery require calling us directly to cancel.`,
      );
    }
  }

  const canUseOnlineFlow = reasons.length === 0;
  const mode: CustomerCancelMode = !canUseOnlineFlow
    ? "call"
    : order.status === "not_yet_accepted"
      ? "instant"
      : policy.cancelMode === "hybrid"
        ? "request"
        : "call";

  return {
    canSelfCancel: canUseOnlineFlow,
    mode,
    isGroceriesLocked: groceriesLocked,
    isPausedByAdmin: pausedByAdmin,
    reasons,
  };
}
