/**
 * @fileoverview Functional UI flow tests covering menu search/filtering,
 * dietary matching (permanent + optional tags), live tiered cart totals,
 * Checkout policy acceptance / pause / delivery minimum guards,
 * ShowcaseImage placeholders, and BrandLogo white-label fallbacks.
 */
import { fireEvent, render, screen } from "@testing-library/react";
import type { User } from "firebase/auth";
import { describe, expect, it, vi } from "vitest";
import { CANCEL_POLICY } from "../lib/cancelPolicy";
import {
  DEFAULT_OPERATIONS_SETTINGS,
  SiteSettingsContext,
  type SiteSettingsContextValue,
} from "../lib/siteSettings";
import type { Category, MenuItem } from "../types/menu";
import PublicMenu from "../components/public/PublicMenu";
import CheckoutForm from "../components/public/PublicCheckout/CheckoutForm";
import ShowcaseImage from "../components/shared/ShowcaseImage";
import BrandLogo from "../components/shared/BrandLogo";

const mockUser = {
  uid: "u-func-1",
  email: "guest@example.com",
  displayName: "Guest User",
} as unknown as User;

const withSettings = (
  ui: React.ReactElement,
  overrides: Partial<SiteSettingsContextValue> = {},
) =>
  render(
    <SiteSettingsContext.Provider
      value={{
        businessInfo: {
          businessName: "Local Catering",
          phone: "555-0100",
          email: "hello@example.com",
          pickupArea: "Downtown",
          hours: "9am - 6pm",
          note: "",
        },
        policy: CANCEL_POLICY,
        blockedDates: [],
        operations: DEFAULT_OPERATIONS_SETTINGS,
        scheduleRules: [],
        customOptions: {},
        loading: false,
        ...overrides,
      }}
    >
      {ui}
    </SiteSettingsContext.Provider>,
  );

describe("PublicMenu functional flows", () => {
  const categories: Category[] = [
    { id: "c1", name: "Appetizers", displayOrder: 1 },
    { id: "c2", name: "Entrees", displayOrder: 2 },
  ];
  const items: MenuItem[] = [
    {
      id: "i1",
      categoryId: "c1",
      name: "Bruschetta Platter",
      price: 10,
      priceUnit: "per tray",
      dietaryTags: ["Vegan"],
      isPopular: true,
      isAvailable: true,
      priceTiers: [{ minQty: 5, unitPrice: 8 }],
    },
    {
      id: "i2",
      categoryId: "c2",
      name: "Baked Ziti Tray",
      price: 40,
      priceUnit: "per tray",
      dietaryTags: ["Vegetarian"],
      optionalDietaryTags: ["Can be made Vegan"],
      isBundle: true,
      isAvailable: true,
    },
    {
      id: "i3",
      categoryId: "c2",
      name: "Herb Roast Beef",
      price: 65,
      priceUnit: "per tray",
      dietaryTags: ["Gluten-Free"],
      isAvailable: true,
    },
  ];

  it("filters by search query across dish names and category names", () => {
    withSettings(
      <PublicMenu
        categories={categories}
        menuItems={items}
        cart={{}}
        onUpdateCartQty={vi.fn()}
        onGoToCheckout={vi.fn()}
      />,
    );

    const search = screen.getByPlaceholderText(/search dishes/i);
    fireEvent.change(search, { target: { value: "Bruschetta" } });
    expect(screen.getByText("Bruschetta Platter")).toBeInTheDocument();
    expect(screen.queryByText("Baked Ziti Tray")).not.toBeInTheDocument();
    expect(screen.queryByText("Herb Roast Beef")).not.toBeInTheDocument();
  });

  it("matches both permanent and optional dietary tags when filtering", () => {
    withSettings(
      <PublicMenu
        categories={categories}
        menuItems={items}
        cart={{}}
        onUpdateCartQty={vi.fn()}
        onGoToCheckout={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /^Vegan$/i }));
    expect(screen.getByText("Bruschetta Platter")).toBeInTheDocument();
    expect(screen.getByText("Baked Ziti Tray")).toBeInTheDocument();
    expect(screen.queryByText("Herb Roast Beef")).not.toBeInTheDocument();
  });

  it("filters by Popular and Combo Packages highlight toggles", () => {
    withSettings(
      <PublicMenu
        categories={categories}
        menuItems={items}
        cart={{}}
        onUpdateCartQty={vi.fn()}
        onGoToCheckout={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /popular/i }));
    expect(screen.getByText("Bruschetta Platter")).toBeInTheDocument();
    expect(screen.queryByText("Herb Roast Beef")).not.toBeInTheDocument();

    // Reset filter and test Combo Packages.
    fireEvent.click(screen.getByRole("button", { name: /popular/i }));
    fireEvent.click(screen.getByRole("button", { name: /combo/i }));
    expect(screen.getByText("Baked Ziti Tray")).toBeInTheDocument();
    expect(screen.queryByText("Bruschetta Platter")).not.toBeInTheDocument();
  });

  it("shows live graduated bulk-tier total in floating CartSummaryBar", () => {
    const onGoToCheckout = vi.fn();
    // 6 Bruschetta: 4 @ $10 ($40) + 2 @ $8 ($16) = $56.00
    withSettings(
      <PublicMenu
        categories={categories}
        menuItems={items}
        cart={{ i1: 6 }}
        onUpdateCartQty={vi.fn()}
        onGoToCheckout={onGoToCheckout}
      />,
    );

    expect(screen.getByText("6 items in cart")).toBeInTheDocument();
    expect(screen.getByText(/\$56\.00/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /go to checkout/i }));
    expect(onGoToCheckout).toHaveBeenCalledTimes(1);
  });
});

describe("CheckoutForm functional guards", () => {
  const sampleCartItems = [
    {
      menuItemId: "i1",
      name: "Bruschetta Platter",
      quantity: 2,
      priceUnit: "per tray",
      basePrice: 25,
      appliedUnitPrice: 25,
      lineTotal: 50,
    },
  ];

  it("keeps Place Order disabled until policy checkbox is accepted", () => {
    withSettings(
      <CheckoutForm
        user={mockUser}
        customerId="c1"
        savedProfiles={[]}
        initialProfile={null}
        cartOrderItems={sampleCartItems}
        subtotal={50}
        onOrderSubmitted={vi.fn()}
      />,
    );

    const submit = screen.getByRole("button", { name: /place order request/i });
    expect(submit).toBeDisabled();

    const policyCheckbox = screen.getByRole("checkbox", {
      name: /i have read and agree to the/i,
    });
    fireEvent.click(policyCheckbox);
    expect(submit).toBeEnabled();
  });

  it("blocks submission and shows notice when online ordering is paused", () => {
    withSettings(
      <CheckoutForm
        user={mockUser}
        customerId="c1"
        savedProfiles={[]}
        initialProfile={null}
        cartOrderItems={sampleCartItems}
        subtotal={50}
        onOrderSubmitted={vi.fn()}
      />,
      {
        operations: {
          ...DEFAULT_OPERATIONS_SETTINGS,
          pauseNewOrders: true,
          announcementMessage: "Booked solid this week!",
        },
      },
    );

    fireEvent.click(
      screen.getByRole("checkbox", { name: /i have read and agree to the/i }),
    );
    expect(
      screen.getByText(/online order requests are temporarily paused/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /place order request/i }),
    ).toBeDisabled();
  });

  it("warns and disables submission when delivery subtotal is below minimum", () => {
    withSettings(
      <CheckoutForm
        user={mockUser}
        customerId="c1"
        savedProfiles={[]}
        initialProfile={null}
        cartOrderItems={sampleCartItems}
        subtotal={50}
        onOrderSubmitted={vi.fn()}
      />,
      {
        operations: {
          ...DEFAULT_OPERATIONS_SETTINGS,
          deliveryMinOrder: 100,
        },
      },
    );

    fireEvent.click(screen.getByRole("button", { name: /delivery/i }));
    fireEvent.click(
      screen.getByRole("checkbox", { name: /i have read and agree to the/i }),
    );
    expect(
      screen.getByText(/delivery requires a minimum order of \$100\.00/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /place order request/i }),
    ).toBeDisabled();
  });
});

describe("ShowcaseImage and BrandLogo functional behavior", () => {
  it("renders a placeholder when no photo is uploaded and an img when provided", () => {
    const { rerender } = render(
      <ShowcaseImage
        src=""
        alt="Hero spread"
        placeholderTitle="Fresh Catering Spread"
      />,
    );
    expect(screen.getByRole("img", { name: "Hero spread" })).toBeInTheDocument();
    expect(screen.getByText("Fresh Catering Spread")).toBeInTheDocument();

    rerender(
      <ShowcaseImage
        src="data:image/jpeg;base64,/9j/4AAQ"
        alt="Hero spread"
        placeholderTitle="Fresh Catering Spread"
      />,
    );
    const img = screen.getByRole("img", { name: "Hero spread" });
    expect(img.tagName).toBe("IMG");
    expect(img).toHaveAttribute("src", "data:image/jpeg;base64,/9j/4AAQ");
  });

  it("renders fallback Local Catering name when empty and custom name when set", () => {
    const { rerender } = render(<BrandLogo name="" />);
    expect(screen.getByText("Local Catering")).toBeInTheDocument();

    rerender(<BrandLogo name="Harbor Events" />);
    expect(screen.getByText("Harbor Events")).toBeInTheDocument();
  });
});
