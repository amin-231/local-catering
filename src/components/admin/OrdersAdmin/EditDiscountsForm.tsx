/**
 * @file Inline editor panel for modifying an existing order's items (quantities
 * with live graduated tier math, requested optional tags, per-item spice level,
 * add/remove items), item/order discounts, internal discount notes, and change log.
 */
import { useState, type FormEvent } from "react";
import { Check, Plus, Trash2, X } from "lucide-react";
import {
  ADMIN_DISCOUNT_NOTES,
  formatOptionalDietaryTag,
  mergeQuickOptions,
  OPTIONAL_DIETARY_TAG_OPTIONS,
} from "../../../lib/quickOptions";
import { useSiteSettings } from "../../../lib/siteSettings";
import { SPICE_LEVELS } from "../../../lib/spiceAndPrefs";
import type { MenuItem } from "../../../types/menu";
import type { Order, OrderItem } from "../../../types/order";
import QuickOptionPicker from "../../shared/QuickOptionPicker";
import OrderChangeFields, {
  type OrderChangeMetaState,
} from "./OrderChangeFields";
import { saveOrderDiscounts } from "./orderActions";
import {
  calcDiscountedTotal,
  calcLineTotal,
  calculateTieredPricing,
} from "./orderUtils";

interface EditDiscountsFormProps {
  order: Order;
  /** Live menu catalog used for tier math, optional tag options, and adding dishes. */
  menuItems?: MenuItem[];
  onClose: () => void;
}

/**
 * Renders the inline items & discounts editor for an existing order card.
 */
export default function EditDiscountsForm({
  order,
  menuItems = [],
  onClose,
}: EditDiscountsFormProps) {
  const { operations, customOptions } = useSiteSettings();
  const [expandedMoreTags, setExpandedMoreTags] = useState<
    Record<number, boolean>
  >({});
  const globalOptionalTags = mergeQuickOptions(
    OPTIONAL_DIETARY_TAG_OPTIONS,
    customOptions.optionalDietaryTags,
  );
  const [editOrderItems, setEditOrderItems] = useState<OrderItem[]>(() =>
    order.items.map((item) => ({
      ...item,
      itemDiscount: item.itemDiscount ?? 0,
      selectedOptionalTags: item.selectedOptionalTags
        ? [...item.selectedOptionalTags]
        : [],
      spiceLevel: item.spiceLevel || "",
    })),
  );
  const [addItemId, setAddItemId] = useState(() => menuItems[0]?.id || "");
  const [editOrderDiscount, setEditOrderDiscount] = useState(() =>
    order.orderDiscount !== undefined && order.orderDiscount > 0
      ? String(order.orderDiscount)
      : "",
  );
  const [editOrderDiscountNote, setEditOrderDiscountNote] = useState(
    () => order.orderDiscountNote || "",
  );
  const [changeMeta, setChangeMeta] = useState<OrderChangeMetaState>({
    reason: "",
    publicNote: "",
    privateNote: "",
  });

  const findMenuItem = (orderItem: OrderItem) =>
    menuItems.find((m) => m.id === orderItem.menuItemId) || null;

  const updateEditItemQty = (index: number, rawQty: string) => {
    const qty = Math.max(1, parseInt(rawQty, 10) || 1);
    setEditOrderItems((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        const disc = item.itemDiscount ?? 0;
        const menuItem = findMenuItem(item);
        if (menuItem) {
          const pricing = calculateTieredPricing(menuItem, qty);
          return {
            ...item,
            quantity: qty,
            appliedUnitPrice: pricing.effectiveUnitPrice,
            tierBreakdown: pricing.breakdown,
            tierSavings: pricing.savings,
            lineTotal: calcDiscountedTotal(pricing.total, disc),
          };
        }
        return {
          ...item,
          quantity: qty,
          lineTotal: calcLineTotal(qty, item.appliedUnitPrice, disc),
        };
      }),
    );
  };

  const updateEditItemDiscount = (index: number, value: string) => {
    const disc = Math.max(0, parseFloat(value) || 0);
    setEditOrderItems((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        const menuItem = findMenuItem(item);
        if (menuItem) {
          const pricing = calculateTieredPricing(menuItem, item.quantity);
          return {
            ...item,
            itemDiscount: disc,
            lineTotal: calcDiscountedTotal(pricing.total, disc),
          };
        }
        return {
          ...item,
          itemDiscount: disc,
          lineTotal: calcLineTotal(item.quantity, item.appliedUnitPrice, disc),
        };
      }),
    );
  };

  const toggleEditItemTag = (index: number, tag: string) => {
    setEditOrderItems((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        const current = item.selectedOptionalTags || [];
        const next = current.includes(tag)
          ? current.filter((t) => t !== tag)
          : [...current, tag];
        return { ...item, selectedOptionalTags: next };
      }),
    );
  };

  const updateEditItemSpice = (index: number, spiceLevel: string) => {
    setEditOrderItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, spiceLevel } : item)),
    );
  };

  const removeEditItem = (index: number) => {
    if (editOrderItems.length <= 1) return;
    setEditOrderItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddMenuItem = () => {
    const found = menuItems.find((m) => m.id === addItemId);
    if (!found) return;
    const qty = found.minQuantity && found.minQuantity > 1 ? found.minQuantity : 1;
    const pricing = calculateTieredPricing(found, qty);
    const nextItem: OrderItem = {
      menuItemId: found.id,
      name: found.name,
      quantity: qty,
      priceUnit: found.priceUnit || "per tray",
      basePrice: found.price ?? 0,
      appliedUnitPrice: pricing.effectiveUnitPrice,
      tierBreakdown: pricing.breakdown,
      tierSavings: pricing.savings,
      itemDiscount: 0,
      ...(found.isTaxable ? { isTaxable: true } : {}),
      selectedOptionalTags: [],
      spiceLevel: "",
      lineTotal: pricing.total,
    };
    setEditOrderItems((prev) => [...prev, nextItem]);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (editOrderItems.length === 0) {
      alert("An order must have at least one item.");
      return;
    }
    const saved = await saveOrderDiscounts(
      order,
      editOrderItems,
      editOrderDiscount,
      editOrderDiscountNote,
      changeMeta,
      operations,
    );
    if (saved) onClose();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg bg-amber-50/60 border border-amber-200 p-4 space-y-3"
    >
      <p className="text-xs font-semibold text-slate-800">
        Edit Ordered Items, Quantities, Tags, Spice &amp; Discounts
      </p>

      <div className="space-y-2.5">
        {editOrderItems.map((item, idx) => {
          const menuItem = findMenuItem(item);
          const dishOptTags = menuItem?.optionalDietaryTags || [];
          const selectedTags = item.selectedOptionalTags || [];
          const showingAll = Boolean(expandedMoreTags[idx]);
          const availableOptTags = mergeQuickOptions(
            dishOptTags,
            showingAll
              ? [...selectedTags, ...globalOptionalTags]
              : selectedTags,
          );
          const hasExtraGlobalTags = globalOptionalTags.some(
            (t) => !dishOptTags.includes(t) && !selectedTags.includes(t),
          );

          return (
            <div
              key={`${item.menuItemId}-${idx}`}
              className="bg-white border border-slate-200 rounded-lg px-3 py-2.5 space-y-2 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-slate-900">
                    {item.name}
                  </span>{" "}
                  <span className="text-slate-500">
                    (avg ${item.appliedUnitPrice.toFixed(2)} {item.priceUnit})
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="text-slate-600">Qty:</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={item.quantity}
                    onChange={(e) => updateEditItemQty(idx, e.target.value)}
                    className="w-16 rounded border border-slate-300 px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />

                  <label className="text-slate-600">Disc ($):</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.itemDiscount || ""}
                    onChange={(e) => updateEditItemDiscount(idx, e.target.value)}
                    placeholder="0.00"
                    className="w-20 rounded border border-slate-300 px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />

                  <span className="font-semibold text-slate-900 w-16 text-right">
                    ${item.lineTotal.toFixed(2)}
                  </span>

                  {editOrderItems.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeEditItem(idx)}
                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                      title="Remove item from order"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-slate-100">
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="text-[10px] font-medium text-sky-800 mr-0.5">
                      Optional tags:
                    </span>
                    {availableOptTags.map((tag) => {
                      const active = selectedTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleEditItemTag(idx, tag)}
                          className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-medium border cursor-pointer ${
                            active
                              ? "bg-sky-600 text-white border-sky-600"
                              : "bg-sky-50 text-sky-900 border-dashed border-sky-300"
                          }`}
                        >
                          <span>{formatOptionalDietaryTag(tag)}</span>
                          {active && <X className="w-2.5 h-2.5" />}
                        </button>
                      );
                    })}
                    {hasExtraGlobalTags && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedMoreTags((prev) => ({
                            ...prev,
                            [idx]: !prev[idx],
                          }))
                        }
                        className="text-[10px] font-semibold text-sky-700 hover:underline px-1 cursor-pointer"
                      >
                        {showingAll ? "Show fewer" : "+ More"}
                      </button>
                    )}
                  </div>

                  {operations.enableSpiceLevelSlider && (
                    <div className="inline-flex items-center gap-1.5">
                      <span className="text-[10px] font-medium text-slate-600">
                        Spice:
                      </span>
                      <select
                        value={item.spiceLevel || ""}
                        onChange={(e) =>
                          updateEditItemSpice(idx, e.target.value)
                        }
                        className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px]"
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
            </div>
          );
        })}
      </div>

      {/* Add another dish to this existing order */}
      {menuItems.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <select
            value={addItemId}
            onChange={(e) => setAddItemId(e.target.value)}
            className="flex-1 min-w-[180px] rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          >
            {menuItems.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} (${(m.price ?? 0).toFixed(2)} {m.priceUnit || "per tray"})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleAddMenuItem}
            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Dish
          </button>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 pt-2 border-t border-amber-200">
        <div>
          <label className="block text-[11px] font-medium text-slate-700 mb-1">
            Final Order Discount ($)
          </label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={editOrderDiscount}
            onChange={(e) => setEditOrderDiscount(e.target.value)}
            placeholder="0.00"
            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
        <QuickOptionPicker
          label="Internal Discount Note (Not on Receipt)"
          options={ADMIN_DISCOUNT_NOTES}
          optionsKey="adminDiscountNotes"
          value={editOrderDiscountNote}
          onChange={setEditOrderDiscountNote}
          noneLabel="No note"
          variant="select"
          placeholder="e.g., Negotiated on phone"
          accent="amber"
        />
      </div>

      <OrderChangeFields value={changeMeta} onChange={setChangeMeta} />

      <div className="flex items-center gap-2 pt-1">
        <button
          type="submit"
          className="inline-flex items-center gap-1 rounded-md bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-700 cursor-pointer"
        >
          <Check className="w-3.5 h-3.5" />
          Save Changes
        </button>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          Cancel
        </button>
      </div>
    </form>
  );
}
