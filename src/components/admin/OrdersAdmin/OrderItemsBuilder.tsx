/**
 * @file Builder section for adding tiered-priced menu items (with optional
 * per-item discounts) to a draft order, plus final order-level discount inputs.
 */
import { useMemo, useState } from "react";
import { Plus, X } from "lucide-react";
import {
  ADMIN_DISCOUNT_NOTES,
  formatOptionalDietaryTag,
  mergeQuickOptions,
  OPTIONAL_DIETARY_TAG_OPTIONS,
} from "../../../lib/quickOptions";
import { useSiteSettings } from "../../../lib/siteSettings";
import { SPICE_LEVELS } from "../../../lib/spiceAndPrefs";
import type { MenuItem } from "../../../types/menu";
import type { OrderItem } from "../../../types/order";
import QuickOptionPicker from "../../shared/QuickOptionPicker";
import {
  calcDiscountedTotal,
  calculateTieredPricing,
} from "./orderUtils";

interface OrderDiscountProps {
  amount: string;
  note: string;
  parsed: number;
  onAmountChange: (value: string) => void;
  onNoteChange: (value: string) => void;
}

interface OrderItemsBuilderProps {
  menuItems: MenuItem[];
  draftItems: OrderItem[];
  subtotal: number;
  total: number;
  /** Optional saved spice preference from the selected customer record. */
  customerPreferredSpice?: string;
  /** Optional saved dietary preferences from the selected customer record. */
  customerPreferredDietaryTags?: string[];
  discount: OrderDiscountProps;
  onAddDraftItem: (item: OrderItem) => void;
  onRemoveDraftItem: (index: number) => void;
}

/**
 * Manages draft line items, live tiered-pricing previews, and order-level discounts.
 *
 * @param props.menuItems - Catalog menu items available to add.
 * @param props.draftItems - Line items currently added to the draft order.
 * @param props.subtotal - Sum of all draft item line totals before the order discount.
 * @param props.total - Final estimated order total after the order discount.
 * @param props.discount - Controlled state and callbacks for the order-level discount and note.
 * @param props.onAddDraftItem - Appends a validated `OrderItem` to the draft order.
 * @param props.onRemoveDraftItem - Removes the draft item at the specified index.
 */
export default function OrderItemsBuilder({
  menuItems,
  draftItems,
  subtotal,
  total,
  customerPreferredSpice = "",
  customerPreferredDietaryTags = [],
  discount,
  onAddDraftItem,
  onRemoveDraftItem,
}: OrderItemsBuilderProps) {
  const { operations, customOptions } = useSiteSettings();
  const [showMoreOptTags, setShowMoreOptTags] = useState(false);
  const globalOptionalTags = mergeQuickOptions(
    OPTIONAL_DIETARY_TAG_OPTIONS,
    customOptions.optionalDietaryTags,
  );
  const [selectedMenuItemId, setSelectedMenuItemId] = useState("");
  const [itemQtyOverride, setItemQtyOverride] = useState<string | null>(null);
  const [itemDiscountInput, setItemDiscountInput] = useState("");
  const [selectedOptTags, setSelectedOptTags] = useState<string[]>([]);
  const [itemSpiceOverride, setItemSpiceOverride] = useState<string | null>(
    null,
  );

  // Default to the first menu item before the user explicitly selects one.
  const effectiveMenuItemId = selectedMenuItemId || menuItems[0]?.id || "";

  const selectedMenuItem = useMemo(
    () => menuItems.find((m) => m.id === effectiveMenuItemId) || null,
    [menuItems, effectiveMenuItemId],
  );

  // Derive the default quantity from the item's minimum quantity until edited by the user.
  const itemQty =
    itemQtyOverride ??
    (selectedMenuItem?.minQuantity && selectedMenuItem.minQuantity > 1
      ? String(selectedMenuItem.minQuantity)
      : "1");

  const previewPricing = useMemo(() => {
    if (!selectedMenuItem) return null;
    const qty = parseInt(itemQty, 10) || 0;
    return calculateTieredPricing(selectedMenuItem, qty);
  }, [selectedMenuItem, itemQty]);

  // Resolve spice: explicit admin override → customer saved preference → menu item default.
  const itemSpiceLevel =
    itemSpiceOverride ??
    (customerPreferredSpice || selectedMenuItem?.defaultSpiceLevel || "");

  // Reset quantity override and discount so the newly selected item uses its own defaults.
  const handleSelectMenuItem = (id: string) => {
    setSelectedMenuItemId(id);
    setItemQtyOverride(null);
    setItemDiscountInput("");
    setSelectedOptTags([]);
    setItemSpiceOverride(null);
  };

  // Validate quantity bounds, apply tiered pricing, and clamp line total to >= 0.
  const handleAdd = () => {
    if (!selectedMenuItem) return;
    const qty = parseInt(itemQty, 10);
    if (Number.isNaN(qty) || qty <= 0) {
      alert("Please enter a valid quantity.");
      return;
    }

    if (selectedMenuItem.minQuantity && qty < selectedMenuItem.minQuantity) {
      alert(
        `"${selectedMenuItem.name}" has a minimum order quantity of ${selectedMenuItem.minQuantity}.`,
      );
      return;
    }

    if (selectedMenuItem.maxQuantity && qty > selectedMenuItem.maxQuantity) {
      alert(
        `"${selectedMenuItem.name}" has a maximum order quantity of ${selectedMenuItem.maxQuantity}.`,
      );
      return;
    }

    const parsedItemDisc = itemDiscountInput.trim()
      ? Math.max(0, parseFloat(itemDiscountInput) || 0)
      : 0;

    const basePrice = selectedMenuItem.price ?? 0;
    const pricing = calculateTieredPricing(selectedMenuItem, qty);
    const newItem: OrderItem = {
      menuItemId: selectedMenuItem.id,
      name: selectedMenuItem.name,
      quantity: qty,
      priceUnit: selectedMenuItem.priceUnit || "per tray",
      basePrice,
      appliedUnitPrice: pricing.effectiveUnitPrice,
      tierBreakdown: pricing.breakdown,
      tierSavings: pricing.savings,
      itemDiscount: parsedItemDisc,
      ...(selectedMenuItem.isTaxable ? { isTaxable: true } : {}),
      ...(selectedOptTags.length > 0
        ? { selectedOptionalTags: selectedOptTags }
        : {}),
      ...(itemSpiceLevel ? { spiceLevel: itemSpiceLevel } : {}),
      lineTotal: calcDiscountedTotal(pricing.total, parsedItemDisc),
    };

    onAddDraftItem(newItem);
    setItemDiscountInput("");
    setSelectedOptTags([]);
    setItemSpiceOverride(null);
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-slate-700 uppercase tracking-wide">
          Add Menu Items & Discounts
        </p>
        {(customerPreferredDietaryTags.length > 0 ||
          customerPreferredSpice) && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-slate-500 font-medium">Customer prefers:</span>
            {customerPreferredDietaryTags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-medium text-emerald-800"
              >
                {tag}
              </span>
            ))}
            {customerPreferredSpice && (
              <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 font-medium text-amber-800">
                Spice: {customerPreferredSpice}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="grid gap-2 sm:grid-cols-12 items-end">
        <div className="sm:col-span-5">
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Menu Item
          </label>
          <select
            value={effectiveMenuItemId}
            onChange={(e) => handleSelectMenuItem(e.target.value)}
            disabled={menuItems.length === 0}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {menuItems.length === 0 ? (
              <option value="">Add menu items first</option>
            ) : (
              menuItems.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} (${(m.price ?? 0).toFixed(2)}{" "}
                  {m.priceUnit || "per tray"}
                  {(m.minQuantity ?? 0) > 0 ? `, min ${m.minQuantity}` : ""}
                  {(m.maxQuantity ?? 0) > 0 ? `, max ${m.maxQuantity}` : ""})
                </option>
              ))
            )}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Qty
          </label>
          <input
            type="number"
            min="1"
            step="1"
            value={itemQty}
            onChange={(e) => setItemQtyOverride(e.target.value)}
            placeholder="Qty"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="sm:col-span-3">
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Item Discount ($)
          </label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={itemDiscountInput}
            onChange={(e) => setItemDiscountInput(e.target.value)}
            placeholder="0.00"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <button
          type="button"
          onClick={handleAdd}
          disabled={!selectedMenuItem}
          className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add
        </button>
      </div>

      {selectedMenuItem && previewPricing && (
        <p className="text-xs text-slate-600">
          Preview for qty {itemQty || 0}:{" "}
          <span className="font-semibold text-emerald-700">
            ${previewPricing.total.toFixed(2)}
          </span>{" "}
          (avg ${previewPricing.effectiveUnitPrice.toFixed(2)}{" "}
          {selectedMenuItem.priceUnit || "per tray"})
          {previewPricing.breakdown && (
            <span className="text-slate-500">
              {" "}
              [{previewPricing.breakdown}]
            </span>
          )}
          {previewPricing.savings > 0 && (
            <span className="text-emerald-700 font-medium">
              {" "}
              (Tier saves ${previewPricing.savings.toFixed(2)})
            </span>
          )}
        </p>
      )}

      {selectedMenuItem && (
        <div className="flex flex-wrap items-center gap-3 pt-0.5 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-sky-800">
              Optional tags:
            </span>
            {mergeQuickOptions(
              selectedMenuItem.optionalDietaryTags || [],
              showMoreOptTags
                ? [...selectedOptTags, ...globalOptionalTags]
                : selectedOptTags,
            ).map((tag) => {
              const active = selectedOptTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() =>
                    setSelectedOptTags((prev) =>
                      prev.includes(tag)
                        ? prev.filter((t) => t !== tag)
                        : [...prev, tag],
                    )
                  }
                  className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-medium border cursor-pointer ${
                    active
                      ? "bg-sky-600 text-white border-sky-600"
                      : "bg-white text-sky-900 border-dashed border-sky-300"
                  }`}
                >
                  <span>{formatOptionalDietaryTag(tag)}</span>
                  {active && <X className="w-2.5 h-2.5" />}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setShowMoreOptTags((prev) => !prev)}
              className="text-[10px] font-semibold text-sky-700 hover:underline px-1 cursor-pointer"
            >
              {showMoreOptTags ? "Show fewer" : "+ More"}
            </button>
          </div>

          {operations.enableSpiceLevelSlider && (
            <div className="inline-flex items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-600">
                Spice:
              </span>
              <select
                value={itemSpiceLevel}
                onChange={(e) => setItemSpiceOverride(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px]"
              >
                <option value="">Default</option>
                {SPICE_LEVELS.map((lvl) => (
                  <option key={lvl.label} value={lvl.label}>
                    {lvl.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {draftItems.length > 0 && (
        <ul className="divide-y divide-slate-200 bg-white rounded-lg border border-slate-200">
          {draftItems.map((item, idx) => (
            <li
              key={idx}
              className="px-3 py-2 flex items-center justify-between text-sm"
            >
              <div>
                <span className="font-medium text-slate-900">{item.name}</span>{" "}
                {item.isTaxable && (
                  <span className="text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-300 px-1.5 py-0.5 rounded mr-1">
                    Taxable
                  </span>
                )}
                <span className="text-slate-500">
                  x {item.quantity} ({item.tierBreakdown ? "avg " : ""}$
                  {item.appliedUnitPrice.toFixed(2)} {item.priceUnit})
                </span>
                {item.tierBreakdown && (
                  <p className="text-[11px] text-slate-500">
                    Tier breakdown: {item.tierBreakdown}
                  </p>
                )}
                {(item.tierSavings ?? 0) > 0 && (
                  <p className="text-[11px] font-medium text-emerald-700">
                    Tier saved ${(item.tierSavings ?? 0).toFixed(2)}
                  </p>
                )}
                {((item.selectedOptionalTags?.length ?? 0) > 0 ||
                  item.spiceLevel) && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {(item.selectedOptionalTags || []).map((tag) => (
                      <span
                        key={tag}
                        className="text-[10px] font-medium bg-sky-50 text-sky-800 border border-dashed border-sky-300 px-1.5 py-0.5 rounded"
                      >
                        {tag}
                      </span>
                    ))}
                    {item.spiceLevel && (
                      <span className="text-[10px] font-medium bg-orange-50 text-orange-800 border border-orange-200 px-1.5 py-0.5 rounded">
                        Spice: {item.spiceLevel}
                      </span>
                    )}
                  </div>
                )}
                {(item.itemDiscount ?? 0) > 0 && (
                  <span className="inline-block mt-0.5 text-xs bg-amber-50 text-amber-800 border border-amber-200 px-1.5 py-0.5 rounded">
                    -${(item.itemDiscount ?? 0).toFixed(2)} item discount
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span className="font-semibold text-slate-900">
                  ${item.lineTotal.toFixed(2)}
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveDraftItem(idx)}
                  className="text-slate-400 hover:text-red-600 cursor-pointer"
                  title="Remove item"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </li>
          ))}
          <li className="px-3 py-2 flex items-center justify-between bg-slate-50 text-xs text-slate-600">
            <span>Subtotal</span>
            <span>${subtotal.toFixed(2)}</span>
          </li>
          {discount.parsed > 0 && (
            <li className="px-3 py-2 flex items-center justify-between bg-amber-50/60 text-xs text-amber-800 font-medium">
              <span>Final Order Discount</span>
              <span>-${discount.parsed.toFixed(2)}</span>
            </li>
          )}
          <li className="px-3 py-2 flex items-center justify-between bg-slate-50 text-sm font-semibold">
            <span>Estimated Order Total</span>
            <span className="text-emerald-700">${total.toFixed(2)}</span>
          </li>
        </ul>
      )}

      <div className="grid gap-3 sm:grid-cols-2 pt-2 border-t border-slate-200">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Final Order Discount ($) (Optional)
          </label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={discount.amount}
            onChange={(e) => discount.onAmountChange(e.target.value)}
            placeholder="0.00"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
        {/* Internal context for admins only; excluded from the customer receipt. */}
        <QuickOptionPicker
          label="Internal Discount Note (Not on Receipt)"
          options={ADMIN_DISCOUNT_NOTES}
          optionsKey="adminDiscountNotes"
          value={discount.note}
          onChange={discount.onNoteChange}
          noneLabel="No note"
          variant="select"
          placeholder="e.g., Negotiated on phone with Rahul"
          accent="amber"
        />
      </div>
    </div>
  );
}
