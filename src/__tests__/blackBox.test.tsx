/**
 * @fileoverview Black-Box tests verifying external behavior, equivalence
 * partitions, and user-visible UI outputs from inputs alone.
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CANCEL_POLICY, getCustomerCancelEligibility } from "../lib/cancelPolicy";
import { calculateTieredPricing } from "../lib/pricing";
import {
  DEFAULT_OPERATIONS_SETTINGS,
  SiteSettingsContext,
} from "../lib/siteSettings";
import type { Category, MenuItem } from "../types/menu";
import type { Order } from "../types/order";
import PublicMenu from "../components/public/PublicMenu";
import ReceiptModal from "../components/shared/ReceiptModal";

describe("Black-Box: Equivalence partitioning", () => {
  const item: MenuItem = {
    id: "bb-1",
    categoryId: "c1",
    name: "Salad Bowl",
    price: 20,
    priceUnit: "per bowl",
    dietaryTags: [],
    isAvailable: true,
    priceTiers: [{ minQty: 6, unitPrice: 15 }],
  };

  it("partitions pricing inputs into invalid, base-only, and bulk-tier classes", () => {
    expect(calculateTieredPricing(item, -5).total).toBe(0);
    expect(calculateTieredPricing(item, 0).total).toBe(0);
    expect(calculateTieredPricing(item, 3).total).toBe(60); // base only
    expect(calculateTieredPricing(item, 8).total).toBe(145); // 5*20 + 3*15
  });

  it("partitions order statuses into cancellable vs closed outcomes", () => {
    const base: Order = {
      id: "o1",
      customerId: "c1",
      customerName: "Alex",
      customerPhone: "555-0100",
      eventDate: "2027-01-20",
      orderDateTime: "2027-01-01T10:00",
      deliveryDateTime: "2027-01-20T12:00",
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
      paymentMethod: "cash",
      notes: "",
    };
    const now = new Date("2027-01-01T12:00:00");

    expect(getCustomerCancelEligibility(base, now, CANCEL_POLICY).mode).toBe("instant");
    expect(
      getCustomerCancelEligibility(
        { ...base, status: "completed" },
        now,
        CANCEL_POLICY,
      ).canSelfCancel,
    ).toBe(false);
    expect(
      getCustomerCancelEligibility(
        { ...base, status: "cancelled" },
        now,
        CANCEL_POLICY,
      ).canSelfCancel,
    ).toBe(false);
  });
});

describe("Black-Box: PublicMenu empty search & recovery", () => {
  const categories: Category[] = [{ id: "c1", name: "Starters", displayOrder: 1 }];
  const items: MenuItem[] = [
    {
      id: "m1",
      categoryId: "c1",
      name: "Caprese Skewers",
      price: 30,
      priceUnit: "per tray",
      dietaryTags: ["Vegetarian"],
      isAvailable: true,
    },
  ];

  it("shows no-match state for unknown query and restores menu when cleared", () => {
    render(
      <SiteSettingsContext.Provider
        value={{
          businessInfo: {
            businessName: "Local Catering",
            phone: "",
            email: "",
            pickupArea: "",
            hours: "",
            note: "",
          },
          policy: CANCEL_POLICY,
          blockedDates: [],
          operations: DEFAULT_OPERATIONS_SETTINGS,
          scheduleRules: [],
          customOptions: {},
          loading: false,
        }}
      >
        <PublicMenu
          categories={categories}
          menuItems={items}
          cart={{}}
          onUpdateCartQty={vi.fn()}
          onGoToCheckout={vi.fn()}
        />
      </SiteSettingsContext.Provider>,
    );

    const search = screen.getByPlaceholderText(/search dishes/i);
    fireEvent.change(search, { target: { value: "zzzz-missing" } });
    expect(screen.queryByText("Caprese Skewers")).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: "" } });
    expect(screen.getByText("Caprese Skewers")).toBeInTheDocument();
  });
});

describe("Black-Box: ReceiptModal invoice output", () => {
  it("renders subtotal, discount, delivery fee, tax, paid deposit, and balance due accurately", () => {
    const order: Order = {
      id: "inv-1",
      orderNumber: "LC-INV00001",
      customerId: "c1",
      customerName: "Morgan Host",
      customerPhone: "555-0199",
      eventDate: "2026-09-10",
      orderDateTime: "2026-09-01T10:00",
      deliveryDateTime: "2026-09-10T17:00",
      fulfillmentType: "delivery",
      deliveryAddressLabel: "Venue",
      deliveryAddress: "100 Event Way",
      status: "accepted",
      items: [
        {
          menuItemId: "m1",
          name: "Pasta Bake",
          quantity: 2,
          priceUnit: "per tray",
          basePrice: 50,
          appliedUnitPrice: 50,
          lineTotal: 100,
        },
      ],
      subtotalAmount: 100,
      orderDiscount: 10,
      deliveryFee: 15,
      taxAmount: 7.2,
      totalAmount: 112.2,
      paymentStatus: "deposit_paid",
      depositAmount: 50,
      paymentMethod: "zelle",
      notes: "Side entrance please",
    };

    render(<ReceiptModal order={order} onClose={vi.fn()} />);
    expect(screen.getByText(/LC-INV00001/)).toBeInTheDocument();
    expect(screen.getByText("-$10.00")).toBeInTheDocument();
    expect(screen.getByText("$15.00")).toBeInTheDocument();
    expect(screen.getByText("$7.20")).toBeInTheDocument();
    expect(screen.getByText("$112.20")).toBeInTheDocument();
    expect(screen.getByText("-$50.00")).toBeInTheDocument();
    expect(screen.getByText("$62.20")).toBeInTheDocument();
  });
});
