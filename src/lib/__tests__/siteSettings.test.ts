/**
 * @fileoverview Unit tests for money rounding, proportional tax scaling,
 * delivery fee rules, and checkout charge totals.
 */
import { describe, expect, it } from "vitest";
import {
  computeCheckoutCharges,
  computeDiscountedTaxableSubtotal,
  DEFAULT_OPERATIONS_SETTINGS,
  roundMoney,
} from "../siteSettings";

describe("roundMoney", () => {
  it("rounds floating point numbers accurately to two decimals", () => {
    expect(roundMoney(0.1 + 0.2)).toBe(0.3);
    expect(roundMoney(1.005)).toBe(1.01);
    expect(roundMoney(19.999)).toBe(20);
  });
});

describe("computeDiscountedTaxableSubtotal", () => {
  it("scales taxable subtotal proportionally after an order discount", () => {
    const items = [
      { lineTotal: 100, isTaxable: true },
      { lineTotal: 100, isTaxable: false },
    ];
    // 200 subtotal - 40 discount = 160 (80% kept) => taxable becomes 80
    expect(computeDiscountedTaxableSubtotal(items, 200, 40)).toBe(80);
  });

  it("returns 0 when subtotal is 0 or discount covers entire order", () => {
    expect(computeDiscountedTaxableSubtotal([], 0, 10)).toBe(0);
    expect(
      computeDiscountedTaxableSubtotal([{ lineTotal: 50, isTaxable: true }], 50, 80),
    ).toBe(0);
  });
});

describe("computeCheckoutCharges", () => {
  const ops = {
    ...DEFAULT_OPERATIONS_SETTINGS,
    deliveryFee: 20,
    freeDeliveryOver: 150,
    taxRatePercent: 10,
    taxAppliesTo: "taxable_items_only" as const,
    taxDeliveryFee: false,
  };

  it("charges delivery fee below free-delivery threshold and taxes only taxable items", () => {
    const res = computeCheckoutCharges(100, "delivery", ops, 40);
    expect(res.deliveryFee).toBe(20);
    expect(res.taxAmount).toBe(4);
    expect(res.totalAmount).toBe(124);
  });

  it("waives delivery fee at or above freeDeliveryOver and on pickup", () => {
    expect(computeCheckoutCharges(150, "delivery", ops, 0).deliveryFee).toBe(0);
    expect(computeCheckoutCharges(50, "pickup", ops, 0).deliveryFee).toBe(0);
  });

  it("taxes all items and delivery fee when configured", () => {
    const allTaxOps = {
      ...ops,
      taxAppliesTo: "all_items" as const,
      taxDeliveryFee: true,
    };
    // (100 + 20) * 10% = 12
    const res = computeCheckoutCharges(100, "delivery", allTaxOps, 0);
    expect(res.taxAmount).toBe(12);
    expect(res.totalAmount).toBe(132);
  });
});
