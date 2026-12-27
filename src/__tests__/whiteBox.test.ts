/**
 * @fileoverview White-Box tests targeting internal branch and path coverage
 * across pricing brackets, schedule override matching/merging, cancellation
 * reasons, and checkout charge rules.
 */
import { describe, expect, it } from "vitest";
import { CANCEL_POLICY, getCustomerCancelEligibility } from "../lib/cancelPolicy";
import { calculateTieredPricing } from "../lib/pricing";
import {
  doesRuleMatchDate,
  getEffectiveOperations,
  getEffectivePolicy,
} from "../lib/scheduleOverrides";
import {
  computeCheckoutCharges,
  DEFAULT_OPERATIONS_SETTINGS,
} from "../lib/siteSettings";
import type { Order } from "../types/order";
import type { ScheduleOverrideRule } from "../types/settings";

const makeRule = (overrides: Partial<ScheduleOverrideRule>): ScheduleOverrideRule => ({
  id: "wb-1",
  name: "Rule",
  enabled: true,
  recurrence: "once",
  operationsOverrides: {},
  policyOverrides: {},
  ...overrides,
});

describe("White-Box: calculateTieredPricing internal branches", () => {
  it("handles firstTierStart === 1 (skips base bracket branch)", () => {
    const res = calculateTieredPricing(
      {
        id: "wb-p1",
        categoryId: "c1",
        name: "Rolls",
        price: 10,
        priceUnit: "each",
        dietaryTags: [],
        isAvailable: true,
        priceTiers: [{ minQty: 1, unitPrice: 8 }],
      },
      5,
    );
    expect(res.total).toBe(40);
    expect(res.breakdown).toBe(""); // single bracket only
    expect(res.savings).toBe(10);
  });

  it("returns empty breakdown when qty stays strictly inside base bracket", () => {
    const res = calculateTieredPricing(
      {
        id: "wb-p2",
        categoryId: "c1",
        name: "Rolls",
        price: 10,
        priceUnit: "each",
        dietaryTags: [],
        isAvailable: true,
        priceTiers: [{ minQty: 10, unitPrice: 8 }],
      },
      4,
    );
    expect(res.total).toBe(40);
    expect(res.breakdown).toBe("");
    expect(res.savings).toBe(0);
  });
});

describe("White-Box: doesRuleMatchDate every branch", () => {
  it("rejects malformed dateYmd strings", () => {
    expect(
      doesRuleMatchDate(makeRule({ recurrence: "once", startDate: "2026-06-01" }), "bad"),
    ).toBe(false);
  });

  it("handles missing startDate, empty daysOfWeek, and invalid monthly/yearly inputs", () => {
    expect(doesRuleMatchDate(makeRule({ recurrence: "once" }), "2026-06-01")).toBe(false);
    expect(
      doesRuleMatchDate(makeRule({ recurrence: "weekly", daysOfWeek: [] }), "2026-06-01"),
    ).toBe(false);
    expect(
      doesRuleMatchDate(makeRule({ recurrence: "monthly", dayStart: 0 }), "2026-06-01"),
    ).toBe(false);
    expect(
      doesRuleMatchDate(
        makeRule({ recurrence: "yearly", monthDayStart: "invalid" }),
        "2026-06-01",
      ),
    ).toBe(false);
  });

  it("matches single-day once rule, weekly weekday, normal monthly, and normal yearly", () => {
    expect(
      doesRuleMatchDate(
        makeRule({ recurrence: "once", startDate: "2026-06-06" }),
        "2026-06-06",
      ),
    ).toBe(true);
    // 2026-06-06 is Saturday (day 6)
    expect(
      doesRuleMatchDate(
        makeRule({ recurrence: "weekly", daysOfWeek: [6] }),
        "2026-06-06",
      ),
    ).toBe(true);
    expect(
      doesRuleMatchDate(
        makeRule({ recurrence: "weekly", daysOfWeek: [1] }),
        "2026-06-06",
      ),
    ).toBe(false);
    expect(
      doesRuleMatchDate(
        makeRule({ recurrence: "monthly", dayStart: 5, dayEnd: 10 }),
        "2026-06-06",
      ),
    ).toBe(true);
    expect(
      doesRuleMatchDate(
        makeRule({ recurrence: "yearly", monthDayStart: "06-01", monthDayEnd: "06-15" }),
        "2026-06-06",
      ),
    ).toBe(true);
  });
});

describe("White-Box: getEffectiveOperations & getEffectivePolicy branches", () => {
  it("returns base objects untouched when no rules match", () => {
    expect(getEffectiveOperations(DEFAULT_OPERATIONS_SETTINGS, [], "2026-06-06")).toBe(
      DEFAULT_OPERATIONS_SETTINGS,
    );
    expect(getEffectivePolicy(CANCEL_POLICY, [], "2026-06-06")).toBe(CANCEL_POLICY);
  });

  it("auto-enables announcement when message is set and announcementEnabled omitted", () => {
    const ops = getEffectiveOperations(
      { ...DEFAULT_OPERATIONS_SETTINGS, announcementEnabled: false },
      [
        makeRule({
          recurrence: "once",
          startDate: "2026-06-06",
          operationsOverrides: { announcementMessage: "Holiday Hours!" },
        }),
      ],
      "2026-06-06",
    );
    expect(ops.announcementEnabled).toBe(true);
    expect(ops.announcementMessage).toBe("Holiday Hours!");
  });

  it("respects explicit announcementEnabled: false even when message is present", () => {
    const ops = getEffectiveOperations(
      { ...DEFAULT_OPERATIONS_SETTINGS, announcementEnabled: true },
      [
        makeRule({
          recurrence: "once",
          startDate: "2026-06-06",
          operationsOverrides: {
            announcementEnabled: false,
            announcementMessage: "Hidden draft",
          },
        }),
      ],
      "2026-06-06",
    );
    expect(ops.announcementEnabled).toBe(false);
  });
});

describe("White-Box: cancelPolicy and checkout charge branches", () => {
  it("includes custom admin pause note when provided and handles in_progress lock", () => {
    const base: Order = {
      id: "wb-o1",
      customerId: "c1",
      customerName: "A",
      customerPhone: "555-0100",
      eventDate: "2027-01-20",
      orderDateTime: "2027-01-01T10:00",
      deliveryDateTime: "",
      fulfillmentType: "pickup",
      deliveryAddressLabel: "",
      deliveryAddress: "",
      status: "in_progress",
      items: [],
      subtotalAmount: 50,
      orderDiscount: 0,
      totalAmount: 50,
      paymentStatus: "unpaid",
      depositAmount: 0,
      paymentMethod: "zelle",
      notes: "",
      customerCancelPaused: true,
      customerCancelPausedNote: "Custom ingredients ordered.",
    };
    const res = getCustomerCancelEligibility(base, new Date("2027-01-01T12:00:00"), CANCEL_POLICY);
    expect(res.isGroceriesLocked).toBe(true);
    expect(res.isPausedByAdmin).toBe(true);
    expect(res.reasons.some((r) => r.includes("Custom ingredients ordered."))).toBe(true);
  });

  it("always charges delivery fee when freeDeliveryOver <= 0 and clamps negative subtotals", () => {
    const charges = computeCheckoutCharges(
      500,
      "delivery",
      { ...DEFAULT_OPERATIONS_SETTINGS, deliveryFee: 25, freeDeliveryOver: 0, taxRatePercent: 0 },
      500,
    );
    expect(charges.deliveryFee).toBe(25);
    expect(charges.taxAmount).toBe(0);

    const neg = computeCheckoutCharges(
      -10,
      "pickup",
      { ...DEFAULT_OPERATIONS_SETTINGS, taxRatePercent: 10, taxAppliesTo: "all_items" },
      -10,
    );
    expect(neg.taxAmount).toBe(0);
  });
});
