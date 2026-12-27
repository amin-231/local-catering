/**
 * @fileoverview Additional tests covering custom BrandLogo uploads,
 * BusinessSettings name/logo editing, showcase slot definitions, address
 * deduplication/syncing, and spice metadata fallbacks.
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CANCEL_POLICY } from "../lib/cancelPolicy";
import {
  getCustomerAddresses,
  syncPrimaryAddress,
} from "../lib/customerAddresses";
import { getShowcaseSlotDef, SHOWCASE_SLOTS } from "../lib/showcaseMedia";
import {
  DEFAULT_OPERATIONS_SETTINGS,
  SiteSettingsContext,
} from "../lib/siteSettings";
import { getSpiceLevelByLabel, SPICE_LEVELS } from "../lib/spiceAndPrefs";
import type { Customer } from "../types/customer";
import BrandLogo from "../components/shared/BrandLogo";
import BusinessSettings from "../components/admin/BusinessSettings";

vi.mock("../lib/firebase", () => ({
  auth: {},
  db: {},
}));

describe("BrandLogo custom upload support", () => {
  it("renders uploaded logo image when logoDataUrl is provided", () => {
    render(
      <BrandLogo
        name="Harbor Catering"
        logoDataUrl="data:image/png;base64,iVBORw0KGgo="
      />,
    );
    const img = screen.getByRole("img", { name: "Harbor Catering logo" });
    expect(img).toHaveAttribute("src", "data:image/png;base64,iVBORw0KGgo=");
    expect(screen.getByText("Harbor Catering")).toBeInTheDocument();
  });

  it("renders icon fallback when no custom logo is uploaded", () => {
    render(<BrandLogo name="Harbor Catering" logoDataUrl="" />);
    expect(
      screen.queryByRole("img", { name: "Harbor Catering logo" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Harbor Catering")).toBeInTheDocument();
  });
});

describe("BusinessSettings name and logo editor", () => {
  it("shows Upload Logo when empty and Change/Remove Logo when a logo is saved", () => {
    const { rerender } = render(
      <SiteSettingsContext.Provider
        value={{
          businessInfo: {
            businessName: "Local Catering",
            logoDataUrl: "",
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
        <BusinessSettings />
      </SiteSettingsContext.Provider>,
    );

    expect(
      screen.getByRole("button", { name: /upload logo/i }),
    ).toBeInTheDocument();
    const nameInput = screen.getByPlaceholderText("Local Catering");
    fireEvent.change(nameInput, { target: { value: "Maple Kitchen" } });
    expect(screen.getByText("Maple Kitchen")).toBeInTheDocument();

    rerender(
      <SiteSettingsContext.Provider
        value={{
          businessInfo: {
            businessName: "Maple Kitchen",
            logoDataUrl: "data:image/jpeg;base64,/9j/4AAQ",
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
        <BusinessSettings />
      </SiteSettingsContext.Provider>,
    );

    expect(
      screen.getByRole("button", { name: /change logo/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /remove logo/i }),
    ).toBeInTheDocument();
  });
});

describe("SHOWCASE_SLOTS definitions", () => {
  it("defines 8 unique slots with editable text on the 3 featured dish cards", () => {
    expect(SHOWCASE_SLOTS).toHaveLength(8);
    const ids = new Set(SHOWCASE_SLOTS.map((s) => s.id));
    expect(ids.size).toBe(8);

    const textSlots = SHOWCASE_SLOTS.filter((s) => s.hasTextFields);
    expect(textSlots.map((s) => s.id)).toEqual([
      "home-featured-1",
      "home-featured-2",
      "home-featured-3",
    ]);
    expect(getShowcaseSlotDef("menu-banner").pageLabel).toBe("Menu");
  });
});

describe("customerAddresses helpers", () => {
  it("deduplicates addresses case-insensitively across addresses, legacy, and profiles", () => {
    const customer: Customer = {
      id: "c1",
      name: "Pat",
      phone: "555-0100",
      address: "123 main st",
      addresses: [{ id: "a1", label: "Home", address: "123 Main St" }],
      profiles: [
        {
          id: "p1",
          label: "Office",
          name: "Pat",
          phone: "555-0100",
          address: "456 Oak Ave",
          isDefault: false,
        },
        {
          id: "p2",
          label: "Dup",
          name: "Pat",
          phone: "555-0100",
          address: "  123 MAIN ST ",
          isDefault: false,
        },
      ],
    };
    const merged = getCustomerAddresses(customer);
    expect(merged.map((a) => a.address)).toEqual(["123 Main St", "456 Oak Ave"]);
  });

  it("syncPrimaryAddress updates the first address or inserts one when empty", () => {
    expect(syncPrimaryAddress([], "100 Elm St", "Home")).toHaveLength(1);
    const updated = syncPrimaryAddress(
      [{ id: "a1", label: "Home", address: "Old St" }],
      "New St",
      "Office",
    );
    expect(updated[0].address).toBe("New St");
    expect(updated[0].label).toBe("Home");
  });
});

describe("spiceAndPrefs metadata", () => {
  it("resolves known levels and falls back to Medium for empty or unknown values", () => {
    expect(SPICE_LEVELS).toHaveLength(5);
    expect(getSpiceLevelByLabel("hot").flameCount).toBe(4);
    expect(getSpiceLevelByLabel("").label).toBe("Medium");
    expect(getSpiceLevelByLabel("mystery-level").label).toBe("Medium");
  });
});
