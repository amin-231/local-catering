/**
 * @fileoverview Plain-English guide explaining Menu Management and graduated
 * bulk price tiers with easy-to-follow examples for the business owner.
 */
import { ArrowRight, UtensilsCrossed } from "lucide-react";
import GuideSectionCard from "./GuideSectionCard";

/** Props for {@link MenuAndPricingGuide}. */
interface MenuAndPricingGuideProps {
  /** Opens the Menu Management page directly from this section. */
  onOpenMenu: () => void;
}

/** Explains categories, dishes, min/max quantities, visibility, and bulk tiers. */
export default function MenuAndPricingGuide({
  onOpenMenu,
}: MenuAndPricingGuideProps) {
  return (
    <GuideSectionCard
      id="guide-menu"
      icon={<UtensilsCrossed className="w-5 h-5" />}
      iconBgClass="bg-amber-100 text-amber-700"
      title="Menu & Bulk Price Tiers"
      subtitle="How to add dishes, control ordering limits, and set automatic group discounts."
    >
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
          <h4 className="font-semibold text-slate-900">1. Add Categories First</h4>
          <p className="text-xs text-slate-600">
            Categories are the collapsible sections customers see on the menu
            (for example: <strong>Appetizers</strong>, <strong>Curries</strong>,{" "}
            <strong>Sweets</strong>). Add your categories before adding dishes.
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
          <h4 className="font-semibold text-slate-900">2. Add or Edit Dishes</h4>
          <p className="text-xs text-slate-600">
            Choose a category, enter the dish name, base price, and unit (like{" "}
            <em>per tray</em> or <em>per piece</em>). Optionally add a
            description, dietary tags (e.g., <em>Vegetarian, Vegan</em>), and{" "}
            <strong>Min / Max Quantity</strong> limits.
          </p>
        </div>
      </div>

      <p className="text-xs text-slate-600">
        <strong>Tip — Popular, Lead Time &amp; Combos:</strong> Check{" "}
        <strong>Popular</strong> to highlight customer favorites, enter{" "}
        <strong>Lead Time (Days)</strong> to warn customers at checkout if they
        book short notice, or check <strong>Combo / Bundle Package</strong> to
        list what&apos;s included in a party package.
      </p>

      <p className="text-xs text-slate-600">
        <strong>Tip — Saved Photo Library:</strong> All dish photos must come
        from your Firebase <strong>Saved Library</strong> so images never break
        if removed from the internet. Use <strong>Upload to Library</strong>,{" "}
        <strong>Find Online</strong>, or paste an image link and click{" "}
        <strong>Save to Library</strong> — then pick any saved photo to reuse
        across dishes. Customers can tap any menu photo to view it larger.
      </p>

      <p className="text-xs text-slate-600">
        <strong>Tip — Hide instead of Delete:</strong> Click{" "}
        <span className="font-medium text-slate-800">Hide</span> on any dish
        that is temporarily sold out or seasonal. Customers won&apos;t see it on
        the website, and you can bring it back anytime with{" "}
        <span className="font-medium text-slate-800">Show</span>.
      </p>

      {/* Plain-English explanation of graduated (marginal) bulk pricing */}
      <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-4 space-y-3">
        <div>
          <h4 className="font-semibold text-amber-950">
            How &ldquo;Bulk Price Tiers (Optional)&rdquo; Works
          </h4>
          <p className="text-xs text-amber-900 mt-1">
            Bulk discounts apply <strong>only to the extra items</strong> once
            an order reaches that quantity — earlier items stay at the regular
            price. The website calculates this automatically everywhere (Menu,
            Cart, Checkout, Orders, and Receipts).
          </p>
        </div>

        <div className="bg-white rounded-lg border border-amber-200 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-amber-100/70 text-amber-950 border-b border-amber-200">
              <tr>
                <th className="py-2 px-3">Example Setup</th>
                <th className="py-2 px-3">Customer Orders</th>
                <th className="py-2 px-3">How Price Is Calculated</th>
                <th className="py-2 px-3 text-right">Total</th>
                <th className="py-2 px-3 text-right">Savings</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-100 text-slate-700">
              <tr>
                <td className="py-2 px-3 font-medium" rowSpan={2}>
                  Base: $8.00
                  <br />
                  Tier: 11+ at $7.00
                </td>
                <td className="py-2 px-3">10 units</td>
                <td className="py-2 px-3">10 &times; $8.00</td>
                <td className="py-2 px-3 text-right font-semibold">$80.00</td>
                <td className="py-2 px-3 text-right text-slate-400">$0.00</td>
              </tr>
              <tr>
                <td className="py-2 px-3">15 units</td>
                <td className="py-2 px-3">
                  10 &times; $8.00 + 5 &times; $7.00{" "}
                  <span className="text-slate-400">(avg $7.67)</span>
                </td>
                <td className="py-2 px-3 text-right font-semibold text-emerald-700">
                  $115.00
                </td>
                <td className="py-2 px-3 text-right font-medium text-emerald-700">
                  $5.00
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <p className="text-xs text-amber-900">
          You can add more than one tier (for example: 11+ at $7.00, and 26+ at
          $6.00). Past orders keep the price snapshot from the day they were
          placed, so updating menu prices later won&apos;t change old receipts.
        </p>
      </div>

      <button
        type="button"
        onClick={onOpenMenu}
        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 cursor-pointer"
      >
        Open Menu Management
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </GuideSectionCard>
  );
}
