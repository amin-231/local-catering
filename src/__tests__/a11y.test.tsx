/**
 * @fileoverview Basic accessibility (a11y) tests ensuring key interactive
 * controls expose proper roles, labels, and keyboard-navigable buttons.
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SpiceLevelSlider from "../components/shared/SpiceLevelSlider";
import ShowcaseImage from "../components/shared/ShowcaseImage";
import CustomerLogin from "../components/public/CustomerLogin";

vi.mock("../lib/firebase", () => ({
  auth: {},
  db: {},
}));

vi.mock("../lib/showcaseMedia", () => ({
  getShowcaseSlotDef: () => ({
    id: "login-welcome",
    pageLabel: "Login",
    label: "Login Photo",
    aspectHint: "3:4",
    defaultTitle: "Welcome Back",
    defaultSubtitle: "",
    defaultAlt: "Warm welcoming catering table setting",
    hasTextFields: false,
  }),
  useShowcaseMedia: () => ({ showcaseMedia: {}, loading: false }),
}));

describe("Accessibility checks", () => {
  it("SpiceLevelSlider exposes a labeled accessible range slider", () => {
    const onChange = vi.fn();
    render(
      <SpiceLevelSlider
        label="Dish Spice Level"
        value="Medium"
        onChange={onChange}
      />,
    );

    const slider = screen.getByRole("slider", { name: "Dish Spice Level" });
    expect(slider).toHaveAttribute("min", "0");
    expect(slider).toHaveAttribute("max", "4");
    fireEvent.change(slider, { target: { value: "3" } });
    expect(onChange).toHaveBeenCalledWith("Hot");
  });

  it("ShowcaseImage placeholder exposes img role and accessible label", () => {
    render(
      <ShowcaseImage
        alt="Featured dish showcase"
        placeholderTitle="Seasonal Entree"
      />,
    );
    expect(
      screen.getByRole("img", { name: "Featured dish showcase" }),
    ).toBeInTheDocument();
  });

  it("CustomerLogin provides accessible tab buttons toggling Sign In and Create Account", () => {
    render(<CustomerLogin onSuccess={vi.fn()} />);
    expect(screen.getByRole("heading", { name: /customer login/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /create account/i }));
    expect(
      screen.getByRole("heading", { name: /create account/i }),
    ).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/your full name/i)).toBeInTheDocument();
  });
});
