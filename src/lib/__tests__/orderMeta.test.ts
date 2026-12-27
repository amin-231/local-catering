/**
 * @fileoverview Unit tests for order numbers, search matching, sorting,
 * payment guards, and deposit/balance calculations.
 */
import { describe, expect, it } from "vitest";
import {
  generateOrderNumber,
  getOrderTotals,
  matchesOrderNumber,
  sortOrders,
} from "../orderMeta";
import type { Order } from "../../types/order";

const makeOrder = (overrides: Partial<Order> = {}): Order => ({
  id: "abc12345xyz",
  customerId: "cust-1",
  customerName: "Alex",
  customerPhone: "555-0100",
  eventDate: "2026-06-15",
  orderDateTime: "2026-06-01T10:00",
  deliveryDateTime: "2026-06-15T12:00",
  fulfillmentType: "pickup",
  deliveryAddressLabel: "",
  deliveryAddress: "",
  status: "accepted",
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

describe("order numbers and search", () => {
  it("generates uppercase LC- prefixed order numbers", () => {
    expect(generateOrderNumber("abc12345xyz")).toBe("LC-ABC12345");
  });

  it("matches case-insensitively with optional leading #", () => {
    const order = makeOrder({ orderNumber: "LC-XYZ99887" });
    expect(matchesOrderNumber(order, "#lc-xyz")).toBe(true);
    expect(matchesOrderNumber(order, "99887")).toBe(true);
    expect(matchesOrderNumber(order, "nope")).toBe(false);
  });
});

describe("getOrderTotals", () => {
  it("forces depositPaid to 0 when paymentStatus is unpaid even if stale deposit exists", () => {
    const order = makeOrder({ paymentStatus: "unpaid", depositAmount: 50 });
    const totals = getOrderTotals(order);
    expect(totals.depositPaid).toBe(0);
    expect(totals.remainingBalance).toBe(100);
  });

  it("caps partial depositPaid at totalAmount so revenue never overcounts", () => {
    const order = makeOrder({
      paymentStatus: "deposit_paid",
      totalAmount: 100,
      depositAmount: 250,
    });
    const totals = getOrderTotals(order);
    expect(totals.depositPaid).toBe(100);
    expect(totals.remainingBalance).toBe(0);
  });

  it("treats paid orders as fully collected and cancelled orders as $0 due", () => {
    const paid = getOrderTotals(makeOrder({ paymentStatus: "paid", depositAmount: 0 }));
    expect(paid.depositPaid).toBe(100);
    expect(paid.remainingBalance).toBe(0);

    const cancelled = getOrderTotals(makeOrder({ status: "cancelled", paymentStatus: "unpaid" }));
    expect(cancelled.remainingBalance).toBe(0);
  });
});

describe("sortOrders", () => {
  it("places active orders soonest-first and terminal orders at bottom newest-first", () => {
    const sorted = sortOrders([
      makeOrder({ id: "comp-old", status: "completed", deliveryDateTime: "2026-05-01T10:00" }),
      makeOrder({ id: "act-late", status: "accepted", deliveryDateTime: "2026-07-01T10:00" }),
      makeOrder({ id: "canc-new", status: "cancelled", deliveryDateTime: "2026-05-20T10:00" }),
      makeOrder({ id: "act-soon", status: "not_yet_accepted", deliveryDateTime: "2026-06-10T10:00" }),
    ]);
    expect(sorted.map((o) => o.id)).toEqual([
      "act-soon",
      "act-late",
      "canc-new",
      "comp-old",
    ]);
  });
});
