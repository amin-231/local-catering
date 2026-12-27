/**
 * @fileoverview Unit tests for cancellation modes, grocery lock, admin pause,
 * order-total thresholds, and minimum notice cutoffs.
 */
import { describe, expect, it } from "vitest";
import { CANCEL_POLICY, getCustomerCancelEligibility } from "../cancelPolicy";
import type { Order } from "../../types/order";

const now = new Date("2026-06-01T12:00:00");

const makeOrder = (overrides: Partial<Order> = {}): Order => ({
  id: "o1",
  customerId: "c1",
  customerName: "Sam",
  customerPhone: "555-0111",
  eventDate: "2026-06-10",
  orderDateTime: "2026-06-01T10:00",
  deliveryDateTime: "2026-06-10T12:00",
  fulfillmentType: "pickup",
  deliveryAddressLabel: "",
  deliveryAddress: "",
  status: "not_yet_accepted",
  items: [],
  subtotalAmount: 200,
  orderDiscount: 0,
  totalAmount: 200,
  paymentStatus: "unpaid",
  depositAmount: 0,
  paymentMethod: "zelle",
  notes: "",
  ...overrides,
});

describe("getCustomerCancelEligibility", () => {
  it("allows instant cancel on eligible unaccepted orders under before_accept_only", () => {
    const res = getCustomerCancelEligibility(makeOrder(), now, CANCEL_POLICY);
    expect(res.canSelfCancel).toBe(true);
    expect(res.mode).toBe("instant");
  });

  it("blocks online cancel on accepted orders under before_accept_only", () => {
    const res = getCustomerCancelEligibility(
      makeOrder({ status: "accepted" }),
      now,
      { ...CANCEL_POLICY, cancelMode: "before_accept_only" },
    );
    expect(res.canSelfCancel).toBe(false);
    expect(res.mode).toBe("call");
  });

  it("returns request mode for accepted eligible orders under hybrid", () => {
    const res = getCustomerCancelEligibility(
      makeOrder({ status: "accepted" }),
      now,
      { ...CANCEL_POLICY, cancelMode: "hybrid" },
    );
    expect(res.canSelfCancel).toBe(true);
    expect(res.mode).toBe("request");
  });

  it("blocks all online cancels under call_only", () => {
    const res = getCustomerCancelEligibility(makeOrder(), now, {
      ...CANCEL_POLICY,
      cancelMode: "call_only",
    });
    expect(res.canSelfCancel).toBe(false);
    expect(res.mode).toBe("call");
  });

  it("blocks when groceries purchased, paused by admin, total >= max, or within notice hours", () => {
    expect(
      getCustomerCancelEligibility(
        makeOrder({ gotGroceriesAt: "2026-06-01T11:00" }),
        now,
        CANCEL_POLICY,
      ).isGroceriesLocked,
    ).toBe(true);

    expect(
      getCustomerCancelEligibility(
        makeOrder({ customerCancelPaused: true }),
        now,
        CANCEL_POLICY,
      ).isPausedByAdmin,
    ).toBe(true);

    expect(
      getCustomerCancelEligibility(
        makeOrder({ totalAmount: 500 }),
        now,
        CANCEL_POLICY,
      ).canSelfCancel,
    ).toBe(false);

    expect(
      getCustomerCancelEligibility(
        makeOrder({ deliveryDateTime: "2026-06-02T12:00" }), // only 24h away (< 48h)
        now,
        CANCEL_POLICY,
      ).canSelfCancel,
    ).toBe(false);
  });
});
