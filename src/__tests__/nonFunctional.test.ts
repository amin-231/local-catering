/**
 * @fileoverview Non-functional tests covering performance budgets, security &
 * URL/XSS sanitization, Firestore rules template invariants, and resilience
 * against corrupted localStorage or incomplete records.
 */
import rulesText from "../../firestore.rules.example?raw";
import { describe, expect, it } from "vitest";
import { getGoogleMapsSearchUrl } from "../lib/customerAddresses";
import { parseDateSafe } from "../lib/dateUtils";
import { isValidImageUrl } from "../lib/imageUtils";
import { getOrderTotals, sortOrders } from "../lib/orderMeta";
import { calculateTieredPricing } from "../lib/pricing";
import { getEffectiveOperations } from "../lib/scheduleOverrides";
import { DEFAULT_OPERATIONS_SETTINGS, toTelHref } from "../lib/siteSettings";
import {
  clearLocalCustomerPrefs,
  loadLocalCustomerPrefs,
  saveLocalCustomerPrefs,
} from "../lib/spiceAndPrefs";
import type { Order } from "../types/order";
import type { ScheduleOverrideRule } from "../types/settings";

describe("Performance budgets", () => {
  it("computes 10,000 multi-tier pricing lookups under 150ms", () => {
    const item = {
      id: "perf-1",
      categoryId: "cat-1",
      name: "Tiered Tray",
      price: 12,
      priceUnit: "per tray",
      dietaryTags: [],
      isAvailable: true,
      priceTiers: [
        { minQty: 5, unitPrice: 10 },
        { minQty: 15, unitPrice: 8.5 },
        { minQty: 30, unitPrice: 7 },
      ],
    };
    const start = performance.now();
    let checksum = 0;
    for (let i = 1; i <= 10_000; i++) {
      checksum += calculateTieredPricing(item, (i % 50) + 1).total;
    }
    const elapsed = performance.now() - start;
    expect(checksum).toBeGreaterThan(0);
    expect(elapsed).toBeLessThan(150);
  });

  it("sorts 2,000 mixed orders under 250ms", () => {
    const statuses: Order["status"][] = [
      "not_yet_accepted",
      "accepted",
      "got_groceries",
      "in_progress",
      "completed",
      "cancelled",
    ];
    const orders: Order[] = Array.from({ length: 2000 }, (_, i) => ({
      id: `o-${i}`,
      customerId: "c1",
      customerName: `Guest ${i}`,
      customerPhone: "555-0100",
      eventDate: `2026-${String((i % 12) + 1).padStart(2, "0")}-${String((i % 28) + 1).padStart(2, "0")}`,
      orderDateTime: "2026-01-01T10:00",
      deliveryDateTime: null,
      fulfillmentType: "pickup",
      deliveryAddressLabel: "",
      deliveryAddress: "",
      status: statuses[i % statuses.length],
      items: [],
      subtotalAmount: 50,
      orderDiscount: 0,
      totalAmount: 50,
      paymentStatus: "unpaid",
      depositAmount: 0,
      paymentMethod: "zelle",
      notes: "",
    }));
    const start = performance.now();
    const sorted = sortOrders(orders);
    const elapsed = performance.now() - start;
    expect(sorted).toHaveLength(2000);
    expect(elapsed).toBeLessThan(250);
  });

  it("resolves precedence across 200 schedule override rules under 100ms", () => {
    const rules: ScheduleOverrideRule[] = Array.from({ length: 200 }, (_, i) => ({
      id: `r-${i}`,
      name: `Rule ${i}`,
      enabled: true,
      recurrence: i % 4 === 0 ? "weekly" : i % 4 === 1 ? "monthly" : i % 4 === 2 ? "yearly" : "once",
      daysOfWeek: [0, 6],
      dayStart: 1,
      dayEnd: 28,
      monthDayStart: "06-01",
      monthDayEnd: "06-30",
      startDate: "2026-06-06",
      endDate: "2026-06-07",
      operationsOverrides: { deliveryFee: i },
      policyOverrides: {},
    }));
    const start = performance.now();
    const ops = getEffectiveOperations(DEFAULT_OPERATIONS_SETTINGS, rules, "2026-06-06");
    const elapsed = performance.now() - start;
    expect(typeof ops.deliveryFee).toBe("number");
    expect(elapsed).toBeLessThan(100);
  });
});

describe("Security and input sanitization", () => {
  it("blocks XSS image URL vectors and accepts safe image URLs", () => {
    expect(isValidImageUrl("javascript:alert(1)")).toBe(false);
    expect(isValidImageUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isValidImageUrl("data:image/svg+xml;base64,PHN2Zz4=")).toBe(false);
    expect(isValidImageUrl("ftp://example.com/photo.jpg")).toBe(false);

    expect(isValidImageUrl("https://example.com/photo.jpg")).toBe(true);
    expect(isValidImageUrl("http://example.com/photo.png")).toBe(true);
    expect(isValidImageUrl("data:image/jpeg;base64,/9j/4AAQ")).toBe(true);
    expect(isValidImageUrl("data:image/webp;base64,UklGR")).toBe(true);
  });

  it("sanitizes tel: links and encodes Google Maps queries safely", () => {
    expect(toTelHref("+1 (555) 123-4567;ext=9")).toBe("tel:+155512345679");
    expect(getGoogleMapsSearchUrl("123 Main St #4 & Oak Ave")).toBe(
      "https://www.google.com/maps/search/?api=1&query=123%20Main%20St%20%234%20%26%20Oak%20Ave",
    );
  });

  it("keeps firestore.rules.example sanitized, bounded, and default-deny", () => {
    expect(rulesText).not.toMatch(/gmail\.com/i);
    expect(rulesText).toContain("admin@test.com");
    expect(rulesText).toContain("match /{document=**}");
    expect(rulesText).toContain("allow read, write: if false;");
    expect(rulesText).toContain("match /showcaseMedia/{slotId}");
    expect(rulesText).toContain("hasOnlyAllowedFields");
    expect(rulesText).toContain("700000");
  });
});

describe("Reliability and boundary resilience", () => {
  it("recovers safely from corrupted JSON in localStorage preferences", () => {
    window.localStorage.setItem("lc_customer_prefs_v1", "{bad-json!!");
    expect(loadLocalCustomerPrefs()).toEqual({ dietaryTags: [], spiceLevel: "" });

    saveLocalCustomerPrefs({ dietaryTags: ["Vegan"], spiceLevel: "Mild" });
    expect(loadLocalCustomerPrefs()).toEqual({
      dietaryTags: ["Vegan"],
      spiceLevel: "Mild",
    });

    clearLocalCustomerPrefs();
    expect(loadLocalCustomerPrefs()).toEqual({ dietaryTags: [], spiceLevel: "" });
  });

  it("never produces NaN from missing optional fields in getOrderTotals", () => {
    const sparseOrder = {
      id: "sparse",
      customerId: "c1",
      customerName: "Sparse",
      customerPhone: "",
      eventDate: "",
      orderDateTime: "",
      deliveryDateTime: null,
      fulfillmentType: "pickup",
      deliveryAddressLabel: "",
      deliveryAddress: "",
      status: "accepted",
      items: [{ menuItemId: "m1", name: "Dish", quantity: 1, priceUnit: "unit", basePrice: 20, appliedUnitPrice: 20, lineTotal: 20 }],
      orderDiscount: 0,
      totalAmount: 20,
      paymentStatus: "deposit_paid",
      paymentMethod: "cash",
      notes: "",
    } as Order;
    const totals = getOrderTotals(sparseOrder);
    for (const val of Object.values(totals)) {
      expect(Number.isNaN(val)).toBe(false);
    }
  });

  it("handles null, undefined, and invalid date inputs gracefully", () => {
    expect(parseDateSafe(null)).toBeNull();
    expect(parseDateSafe(undefined)).toBeNull();
    expect(parseDateSafe("invalid-date")).toBeNull();
  });
});
