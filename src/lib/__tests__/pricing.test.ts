/**
 * @fileoverview Unit tests for graduated bulk-tier pricing calculations.
 */
import { describe, expect, it } from "vitest";
import { calculateTieredPricing } from "../pricing";
import type { MenuItem } from "../../types/menu";

const baseItem = (overrides: Partial<MenuItem> = {}): MenuItem => ({
  id: "item-1",
  categoryId: "cat-1",
  name: "Garden Pasta Tray",
  price: 10,
  priceUnit: "per tray",
  dietaryTags: [],
  isAvailable: true,
  ...overrides,
});

describe("calculateTieredPricing", () => {
  it("returns zero total and savings for qty <= 0", () => {
    expect(calculateTieredPricing(baseItem(), 0)).toEqual({
      total: 0,
      effectiveUnitPrice: 10,
      breakdown: "",
      savings: 0,
    });
    expect(calculateTieredPricing(baseItem(), -3).total).toBe(0);
  });

  it("charges flat base price when no tiers exist", () => {
    const res = calculateTieredPricing(baseItem({ price: 8.5 }), 4);
    expect(res.total).toBe(34);
    expect(res.effectiveUnitPrice).toBe(8.5);
    expect(res.breakdown).toBe("");
    expect(res.savings).toBe(0);
  });

  it("applies progressive graduated brackets across multiple tiers", () => {
    const item = baseItem({
      price: 8,
      priceTiers: [
        // Deliberately unsorted to verify sorting by minQty.
        { minQty: 21, unitPrice: 6 },
        { minQty: 11, unitPrice: 7 },
      ],
    });
    // 1..10 @ $8 = $80, 11..20 @ $7 = $70, 21..25 @ $6 = $30 => $180
    const res = calculateTieredPricing(item, 25);
    expect(res.total).toBe(180);
    expect(res.savings).toBe(20); // regular = 25 * 8 = 200
    expect(res.effectiveUnitPrice).toBe(7.2);
    expect(res.breakdown).toBe("10 @ $8.00 + 10 @ $7.00 + 5 @ $6.00");
  });

  it("rounds floating-point arithmetic cleanly to cents", () => {
    const item = baseItem({ price: 0.1 });
    const res = calculateTieredPricing(item, 3);
    expect(res.total).toBe(0.3);
    expect(res.effectiveUnitPrice).toBe(0.1);
  });

  it("ignores invalid zero/negative minQty tiers", () => {
    const item = baseItem({
      price: 12,
      priceTiers: [{ minQty: 0, unitPrice: 5 }],
    });
    const res = calculateTieredPricing(item, 3);
    expect(res.total).toBe(36);
    expect(res.savings).toBe(0);
  });
});
