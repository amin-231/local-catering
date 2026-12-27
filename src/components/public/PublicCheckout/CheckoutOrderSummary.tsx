/**
 * @fileoverview Checkout order summary listing cart items, tiered pricing
 * breakdowns, remove actions, permanent (fixed) dietary tags, ONLY the
 * admin-approved optional/temporary dietary tags configured on each menu item,
 * and a drag-to-select per-item spice/hotness slider pre-filled from the dish's
 * optional `defaultSpiceLevel`.
 */
import { Trash2, X } from "lucide-react";
import { formatOptionalDietaryTag } from "../../../lib/quickOptions";
import { useSiteSettings } from "../../../lib/siteSettings";
import type { MenuItem } from "../../../types/menu";
import type { OrderItem } from "../../../types/order";
import SpiceLevelSlider from "../../shared/SpiceLevelSlider";

export interface ItemCustomization {
  selectedOptionalTags: string[];
  spiceLevel: string;
}

/** Props for {@link CheckoutOrderSummary}. */
interface CheckoutOrderSummaryProps {
  /** Computed order line items currently in the cart (with any customizations merged). */
  items: OrderItem[];
  /** Live menu items used to look up permanent/optional tags and default spice per dish. */
  menuItems?: MenuItem[];
  /** Optional spice preference saved in the customer's Profile. */
  preferredSpiceLevel?: string;
  /** Menu item IDs whose spice level the customer explicitly tweaked at Checkout. */
  customizedSpiceIds?: string[];
  /** Sum of all item line totals. */
  subtotal: number;
  /** Removes a line item from the cart by menu item ID. */
  onRemoveItem: (menuItemId: string) => void;
  /** Adds or removes an admin-approved optional/temporary dietary tag for a specific menu item. */
  onToggleOptionalTag?: (menuItemId: string, tag: string) => void;
  /** Updates per-item spice level override. */
  onChangeItemSpice?: (menuItemId: string, spiceLevel: string) => void;
}

/**
 * Displays the itemized checkout summary sidebar including graduated tier
 * breakdowns, permanent (fixed) tags, item-specific optional tag toggles, and
 * a drag-to-select per-item spice slider.
 */
export default function CheckoutOrderSummary({
  items,
  menuItems = [],
  preferredSpiceLevel = "",
  customizedSpiceIds = [],
  subtotal,
  onRemoveItem,
  onToggleOptionalTag,
  onChangeItemSpice,
}: CheckoutOrderSummaryProps) {
  const { operations } = useSiteSettings();
  const showTaxTags = operations.taxRatePercent > 0;
  const showSpice =
    operations.enableSpiceLevelSlider && Boolean(onChangeItemSpice);

  return (
    <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
      <h2 className="text-base font-semibold text-slate-900">Your Items</h2>
      <ul className="divide-y divide-slate-100">
        {items.map((item) => {
          const menuItem = menuItems.find((m) => m.id === item.menuItemId);
          const permanentTags = menuItem?.dietaryTags || [];
          // Customers see ONLY the optional tags explicitly approved by admin on this dish.
          const dishOptTags = menuItem?.optionalDietaryTags || [];
          const selectedOptTags = item.selectedOptionalTags || [];
          const effectiveItemSpice =
            item.spiceLevel || menuItem?.defaultSpiceLevel || "Medium";

          return (
            <li key={item.menuItemId} className="py-3 space-y-2.5 text-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <p className="font-medium text-slate-900">
                    {item.name} x {item.quantity}
                    {showTaxTags && item.isTaxable && (
                      <span className="ml-1.5 inline-block text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-300 px-1.5 py-0.5 rounded align-middle">
                        Taxable
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-500">
                    {item.tierBreakdown ? "avg " : ""}$
                    {item.appliedUnitPrice.toFixed(2)} {item.priceUnit}
                  </p>
                  {item.tierBreakdown && (
                    <p className="text-[11px] text-slate-500">
                      {item.tierBreakdown}
                    </p>
                  )}
                  {(item.tierSavings ?? 0) > 0 && (
                    <p className="text-[11px] font-medium text-emerald-700">
                      Tier saved ${(item.tierSavings ?? 0).toFixed(2)}
                    </p>
                  )}
                  {permanentTags.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {permanentTags.map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200 px-1.5 py-0.5 rounded"
                          title="Permanent recipe tag (cannot be removed)"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-semibold text-slate-900">
                    ${item.lineTotal.toFixed(2)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.menuItemId)}
                    className="text-slate-400 hover:text-red-600 cursor-pointer"
                    title="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Add / remove ONLY optional tags approved by admin for this dish */}
              {onToggleOptionalTag && dishOptTags.length > 0 && (
                <div className="space-y-1 pl-0.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-sky-800">
                    Optional Requests (tap to add/remove):
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {dishOptTags.map((rawTag) => {
                      const label = formatOptionalDietaryTag(rawTag);
                      const active = selectedOptTags.includes(rawTag);
                      return (
                        <button
                          key={rawTag}
                          type="button"
                          onClick={() =>
                            onToggleOptionalTag(item.menuItemId, rawTag)
                          }
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium border cursor-pointer transition-colors ${
                            active
                              ? "bg-sky-600 text-white border-sky-600"
                              : "bg-sky-50/70 text-sky-900 border-dashed border-sky-300 hover:bg-sky-100"
                          }`}
                        >
                          <span>{label}</span>
                          {active && <X className="w-2.5 h-2.5" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Per-item drag-to-select spice level slider */}
              {showSpice && (
                <SpiceLevelSlider
                  label={
                    customizedSpiceIds.includes(item.menuItemId)
                      ? "Spice Level"
                      : preferredSpiceLevel
                        ? `Spice (Your Profile: ${preferredSpiceLevel})`
                        : menuItem?.defaultSpiceLevel
                          ? `Spice (Menu Default: ${menuItem.defaultSpiceLevel})`
                          : "Spice Level"
                  }
                  value={effectiveItemSpice}
                  onChange={(lvl) => onChangeItemSpice?.(item.menuItemId, lvl)}
                  compact
                />
              )}
            </li>
          );
        })}
      </ul>
      <div className="border-t border-slate-200 pt-3 flex items-center justify-between text-base font-bold">
        <span>Items Subtotal</span>
        <span className="text-emerald-700">${subtotal.toFixed(2)}</span>
      </div>
    </div>
  );
}
