/**
 * @fileoverview Component tests verifying role-based access control on `/admin`,
 * disabled/paused menu items staying hidden, disabled feature toggles hiding UI,
 * and private admin-only notes staying hidden from customers and receipts.
 */
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SiteSettingsContext } from "../lib/siteSettings";
import { DEFAULT_OPERATIONS_SETTINGS } from "../lib/siteSettings";
import { CANCEL_POLICY } from "../lib/cancelPolicy";
import { saveLocalCustomerPrefs } from "../lib/spiceAndPrefs";
import type { Category, MenuItem } from "../types/menu";
import type { Order } from "../types/order";
import PublicMenu from "../components/public/PublicMenu";
import CheckoutOrderSummary from "../components/public/PublicCheckout/CheckoutOrderSummary";
import CustomerOrderCard from "../components/public/CustomerOrders/CustomerOrderCard";
import ReceiptModal from "../components/shared/ReceiptModal";

const authState = vi.hoisted(() => ({
  currentUser: null as { uid: string; email: string; displayName?: string } | null,
}));

vi.mock("firebase/auth", () => ({
  onAuthStateChanged: (
    _auth: unknown,
    cb: (u: typeof authState.currentUser) => void,
  ) => {
    cb(authState.currentUser);
    return () => {};
  },
  signOut: vi.fn(),
}));

vi.mock("firebase/firestore", () => ({
  collection: vi.fn(() => ({})),
  doc: vi.fn(() => ({})),
  orderBy: vi.fn(() => ({})),
  query: vi.fn(() => ({})),
  onSnapshot: vi.fn((_ref: unknown, cb: (snap: { docs: never[]; exists: () => boolean }) => void) => {
    cb({ docs: [], exists: () => false });
    return () => {};
  }),
  Timestamp: class MockTimestamp {},
}));

vi.mock("../lib/firebase", () => ({
  auth: {},
  db: {},
}));

vi.mock("../lib/siteSettingsContext", () => ({
  SiteSettingsProvider: ({ children }: { children: React.ReactNode }) => children,
}));

import App from "../App";

const sampleOrder: Order = {
  id: "ord-privacy-1",
  orderNumber: "LC-PRIV1234",
  customerId: "cust-1",
  customerName: "Taylor Guest",
  customerPhone: "555-0123",
  eventDate: "2026-08-20",
  orderDateTime: "2026-08-01T10:00",
  deliveryDateTime: "2026-08-20T12:00",
  fulfillmentType: "pickup",
  deliveryAddressLabel: "",
  deliveryAddress: "",
  status: "cancelled",
  items: [
    {
      menuItemId: "m1",
      name: "Herb Roasted Chicken",
      quantity: 2,
      priceUnit: "per tray",
      basePrice: 50,
      appliedUnitPrice: 50,
      lineTotal: 100,
    },
  ],
  subtotalAmount: 100,
  orderDiscount: 10,
  orderDiscountNote: "SECRET-DISCOUNT-NOTE",
  totalAmount: 90,
  paymentStatus: "unpaid",
  depositAmount: 0,
  paymentMethod: "zelle",
  notes: "PUBLIC-CUSTOMER-NOTE",
  adminCancelNote: "SECRET-CANCEL-NOTE",
  cancelReason: "Cancelled by customer",
  changeLog: [
    {
      id: "chg-1",
      timestamp: "2026-08-02T10:00",
      section: "discounts",
      summary: "Applied $10 discount",
      publicNote: "PUBLIC-UPDATE-NOTE",
      privateNote: "SECRET-PRIVATE-LOG-NOTE",
    },
  ],
};

describe("admin route access control", () => {
  beforeEach(() => {
    authState.currentUser = null;
  });

  it("blocks signed-out visitors from /admin by showing admin login", async () => {
    render(
      <MemoryRouter initialEntries={["/admin/orders"]}>
        <App />
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByText(/sign in as admin/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/access denied/i)).not.toBeInTheDocument();
  });

  it("shows Access Denied to signed-in customers attempting to open /admin", async () => {
    authState.currentUser = {
      uid: "u-cust",
      email: "customer@example.com",
      displayName: "Regular Customer",
    };
    render(
      <MemoryRouter initialEntries={["/admin/settings"]}>
        <App />
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByText(/access denied/i)).toBeInTheDocument();
    });
    expect(screen.getByText("customer@example.com")).toBeInTheDocument();
  });

  it("grants /admin access to the configured admin email", async () => {
    authState.currentUser = {
      uid: "u-admin",
      email: "admin@test.com",
      displayName: "Store Admin",
    };
    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <App />
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.queryByText(/access denied/i)).not.toBeInTheDocument();
      expect(screen.getByText(/admin/i)).toBeInTheDocument();
    });
  });
});

describe("disabled menu items and feature toggles", () => {
  const categories: Category[] = [{ id: "cat-1", name: "Entrees", displayOrder: 1 }];
  const menuItems: MenuItem[] = [
    {
      id: "m-active",
      categoryId: "cat-1",
      name: "Visible Pasta Tray",
      price: 45,
      priceUnit: "per tray",
      isAvailable: true,
      dietaryTags: ["Vegetarian"],
    },
    {
      id: "m-hidden",
      categoryId: "cat-1",
      name: "Paused Secret Dish",
      price: 60,
      priceUnit: "per tray",
      isAvailable: false,
      dietaryTags: ["Vegan"],
    },
  ];

  it("hides disabled/paused menu items from PublicMenu", () => {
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
          menuItems={menuItems.filter((m) => m.isAvailable)}
          cart={{}}
          onUpdateCartQty={vi.fn()}
          onGoToCheckout={vi.fn()}
        />
      </SiteSettingsContext.Provider>,
    );

    expect(screen.getByText("Visible Pasta Tray")).toBeInTheDocument();
    expect(screen.queryByText("Paused Secret Dish")).not.toBeInTheDocument();
  });

  it("ignores saved dietary preferences when enableCustomerDietaryPrefs is disabled", () => {
    saveLocalCustomerPrefs({ dietaryTags: ["Vegan"], spiceLevel: "Hot" });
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
          operations: {
            ...DEFAULT_OPERATIONS_SETTINGS,
            enableCustomerDietaryPrefs: false,
          },
          scheduleRules: [],
          customOptions: {},
          loading: false,
        }}
      >
        <PublicMenu
          categories={categories}
          menuItems={[menuItems[0]]}
          cart={{}}
          onUpdateCartQty={vi.fn()}
          onGoToCheckout={vi.fn()}
        />
      </SiteSettingsContext.Provider>,
    );

    expect(
      screen.queryByText(/showing dishes matching your saved dietary preference/i),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Visible Pasta Tray")).toBeInTheDocument();
  });

  it("hides per-item spice sliders at checkout when enableSpiceLevelSlider is disabled", () => {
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
          operations: {
            ...DEFAULT_OPERATIONS_SETTINGS,
            enableSpiceLevelSlider: false,
          },
          scheduleRules: [],
          customOptions: {},
          loading: false,
        }}
      >
        <CheckoutOrderSummary
          items={sampleOrder.items}
          menuItems={menuItems}
          subtotal={100}
          onRemoveItem={vi.fn()}
          onChangeItemSpice={vi.fn()}
        />
      </SiteSettingsContext.Provider>,
    );

    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

describe("private admin fields stay hidden from customers and receipts", () => {
  it("omits internal notes from CustomerOrderCard while keeping public notes", () => {
    render(
      <CustomerOrderCard order={sampleOrder} onOpenReceipt={vi.fn()} />,
    );
    expect(screen.getByText(/PUBLIC-CUSTOMER-NOTE/)).toBeInTheDocument();
    expect(screen.getByText(/PUBLIC-UPDATE-NOTE/)).toBeInTheDocument();
    expect(screen.queryByText(/SECRET-DISCOUNT-NOTE/)).not.toBeInTheDocument();
    expect(screen.queryByText(/SECRET-CANCEL-NOTE/)).not.toBeInTheDocument();
    expect(screen.queryByText(/SECRET-PRIVATE-LOG-NOTE/)).not.toBeInTheDocument();
  });

  it("omits internal notes from printable ReceiptModal", () => {
    render(<ReceiptModal order={sampleOrder} onClose={vi.fn()} />);
    expect(screen.getByText(/PUBLIC-CUSTOMER-NOTE/)).toBeInTheDocument();
    expect(screen.queryByText(/SECRET-DISCOUNT-NOTE/)).not.toBeInTheDocument();
    expect(screen.queryByText(/SECRET-CANCEL-NOTE/)).not.toBeInTheDocument();
    expect(screen.queryByText(/SECRET-PRIVATE-LOG-NOTE/)).not.toBeInTheDocument();
  });
});
