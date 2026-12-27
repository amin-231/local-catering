/**
 * @fileoverview Boundary Value Analysis (BVA) tests probing off-by-one edges
 * across pricing tiers, cancellation thresholds, free-delivery cutoffs,
 * calendar ranges, rounding, and payload size limits.
 */
import rulesText from "../../firestore.rules.example?raw";
import { describe, expect, it } from "vitest";
import { CANCEL_POLICY, getCustomerCancelEligibility } from "../lib/cancelPolicy";
import { isValidImageUrl } from "../lib/imageUtils";
import { getOrderTotals } from "../lib/orderMeta";
import { calculateTieredPricing } from "../lib/pricing";
import { doesRuleMatchDate } from "../lib/scheduleOverrides";
import {
  computeCheckoutCharges,
  DEFAULT_OPERATIONS_SETTINGS,
  roundMoney,
} from "../lib/siteSettings";
import type { Order } from "../types/order";

const makeOrder = (overrides: Partial<Order> = {}): Order => ({
  id: "bva-1",
  customerId: "c1",
  customerName: "BVA",
  customerPhone: "555-0100",
  eventDate: "2026-06-10",
  orderDateTime: "2026-06-01T10:00",
  deliveryDateTime: "2026-06-10T12:00",
  fulfillmentType: "pickup",
  deliveryAddressLabel: "",
  deliveryAddress: "",
  status: "not_yet_accepted",
  items: [],
  subtotalAmount: 100,
  orderDiscount: 0,
  totalAmount: 100,
  paymentStatus: "unpaid",
  depositAmount: 0,
  paymentMethod: "zelle",
  notes: "",
  ...overrides,
});

describe("Boundary: Pricing tier edges (qty 0, 1, min-1, min, min+1)", () => {
  const item = {
    id: "bva-item",
    categoryId: "c1",
    name: "Tray",
    price: 10,
    priceUnit: "per tray",
    dietaryTags: [],
    isAvailable: true,
    priceTiers: [{ minQty: 10, unitPrice: 8 }],
  };

  it("switches pricing cleanly right at minQty = 10", () => {
    expect(calculateTieredPricing(item, 0).total).toBe(0);
    expect(calculateTieredPricing(item, 1).total).toBe(10);
    expect(calculateTieredPricing(item, 9).total).toBe(90);
    expect(calculateTieredPricing(item, 10).total).toBe(98); // 9*10 + 1*8
    expect(calculateTieredPricing(item, 11).total).toBe(106); // 9*10 + 2*8
  });
});

describe("Boundary: Cancellation policy dollar & hour cutoffs", () => {
  const now = new Date("2026-06-01T12:00:00");

  it("enforces exact $500.00 ceiling ($499.99 allowed, $500.00 & $500.01 blocked)", () => {
    expect(
      getCustomerCancelEligibility(makeOrder({ totalAmount: 499.99 }), now, CANCEL_POLICY)
        .canSelfCancel,
    ).toBe(true);
    expect(
      getCustomerCancelEligibility(makeOrder({ totalAmount: 500.0 }), now, CANCEL_POLICY)
        .canSelfCancel,
    ).toBe(false);
    expect(
      getCustomerCancelEligibility(makeOrder({ totalAmount: 500.01 }), now, CANCEL_POLICY)
        .canSelfCancel,
    ).toBe(false);
  });

  it("enforces exact 48-hour notice cutoff (47h59m blocked, 48h00m & 48h01m allowed)", () => {
    expect(
      getCustomerCancelEligibility(
        makeOrder({ deliveryDateTime: "2026-06-03T11:59" }),
        now,
        CANCEL_POLICY,
      ).canSelfCancel,
    ).toBe(false);
    expect(
      getCustomerCancelEligibility(
        makeOrder({ deliveryDateTime: "2026-06-03T12:00" }),
        now,
        CANCEL_POLICY,
      ).canSelfCancel,
    ).toBe(true);
    expect(
      getCustomerCancelEligibility(
        makeOrder({ deliveryDateTime: "2026-06-03T12:01" }),
        now,
        CANCEL_POLICY,
      ).canSelfCancel,
    ).toBe(true);
  });
});

describe("Boundary: Free delivery cutoff ($149.99 vs $150.00 vs $150.01)", () => {
  const ops = { ...DEFAULT_OPERATIONS_SETTINGS, deliveryFee: 20, freeDeliveryOver: 150 };

  it("waives delivery fee starting strictly at $150.00", () => {
    expect(computeCheckoutCharges(149.99, "delivery", ops).deliveryFee).toBe(20);
    expect(computeCheckoutCharges(150.0, "delivery", ops).deliveryFee).toBe(0);
    expect(computeCheckoutCharges(150.01, "delivery", ops).deliveryFee).toBe(0);
  });
});

describe("Boundary: Monthly/yearly schedule range edges", () => {
  it("enforces day bounds 1 and 31 and rejects 0 and 32", () => {
    const valid = {
      id: "m",
      name: "M",
      enabled: true,
      recurrence: "monthly" as const,
      dayStart: 1,
      dayEnd: 31,
      operationsOverrides: {},
      policyOverrides: {},
    };
    expect(doesRuleMatchDate(valid, "2026-01-01")).toBe(true);
    expect(doesRuleMatchDate(valid, "2026-01-31")).toBe(true);
    expect(doesRuleMatchDate({ ...valid, dayStart: 0 }, "2026-01-01")).toBe(false);
    expect(doesRuleMatchDate({ ...valid, dayEnd: 32 }, "2026-01-31")).toBe(false);
  });

  it("handles New Year boundary 12-31 and 01-01 cleanly", () => {
    const rule = {
      id: "y",
      name: "NY",
      enabled: true,
      recurrence: "yearly" as const,
      monthDayStart: "12-31",
      monthDayEnd: "01-01",
      operationsOverrides: {},
      policyOverrides: {},
    };
    expect(doesRuleMatchDate(rule, "2026-12-30")).toBe(false);
    expect(doesRuleMatchDate(rule, "2026-12-31")).toBe(true);
    expect(doesRuleMatchDate(rule, "2027-01-01")).toBe(true);
    expect(doesRuleMatchDate(rule, "2027-01-02")).toBe(false);
  });
});

describe("Boundary: Rounding, deposit caps, and image data URL limits", () => {
  it("handles zero, half-cent, and negative deposit boundaries", () => {
    expect(roundMoney(0)).toBe(0);
    expect(roundMoney(1.005)).toBe(1.01);

    expect(
      getOrderTotals(makeOrder({ paymentStatus: "deposit_paid", totalAmount: 100, depositAmount: -5 }))
        .depositPaid,
    ).toBe(0);
    expect(
      getOrderTotals(makeOrder({ paymentStatus: "deposit_paid", totalAmount: 100, depositAmount: 100 }))
        .remainingBalance,
    ).toBe(0);
    expect(
      getOrderTotals(makeOrder({ paymentStatus: "deposit_paid", totalAmount: 100, depositAmount: 100.01 }))
        .depositPaid,
    ).toBe(100);
  });

  it("enforces dataUrl size limit in isValidImageUrl and Firestore rules template", () => {
    const prefix = "data:image/jpeg;base64,";
    const maxLen = 450 * 1024 * 1.4;
    const within = prefix + "A".repeat(Math.floor(maxLen - prefix.length));
    const over = prefix + "A".repeat(Math.ceil(maxLen + 10));
    expect(isValidImageUrl(within)).toBe(true);
    expect(isValidImageUrl(over)).toBe(false);
    expect(rulesText).toContain("<= 700000");
  });
});
