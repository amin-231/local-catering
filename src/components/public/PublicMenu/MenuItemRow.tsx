/**
 * @fileoverview Individual menu item row with tiered pricing display, badges,
 * and cart quantity stepper/input controls.
 */
import { useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import type { MenuItem } from "../../../types/menu";
import { calculateTieredPricing } from "../../../lib/pricing";
import { formatOptionalDietaryTag } from "../../../lib/quickOptions";

/** Props for {@link MenuItemRow}. */
interface MenuItemRowProps {
  /** Menu item to display. */
  item: MenuItem;
  /** Current quantity of this item in the customer's cart (0 if absent). */
  qtyInCart: number;
  /** Callback invoked with the desired next quantity (0 removes the item). */
  onUpdateCartQty: (item: MenuItem, nextQty: number) => void;
}

/**
 * Displays a single menu dish along with effective/average unit pricing,
 * min/max and dietary badges, bulk tier thresholds, and quantity controls.
 */
export default function MenuItemRow({
  item,
  qtyInCart,
  onUpdateCartQty,
}: MenuItemRowProps) {
  // Buffers raw text while the quantity input is focused so users can type
  // freely (or clear the field) without triggering mid-keystroke clamping.
  const [draftQty, setDraftQty] = useState<string | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const pricing =
    qtyInCart > 0 ? calculateTieredPricing(item, qtyInCart) : null;
  const unitPrice = pricing ? pricing.effectiveUnitPrice : (item.price ?? 0);
  const minQty =
    item.minQuantity && item.minQuantity > 0 ? item.minQuantity : 1;
  const maxQty =
    item.maxQuantity && item.maxQuantity > 0 ? item.maxQuantity : undefined;
  const atMax = maxQty !== undefined && qtyInCart >= maxQty;

  // Commits the typed quantity on blur/Enter; empty or invalid input reverts
  // silently to the existing cart quantity.
  const commitDraftQty = () => {
    if (draftQty === null) return;
    const trimmed = draftQty.trim();
    setDraftQty(null);
    if (trimmed === "") return;
    const parsed = parseInt(trimmed, 10);
    if (!Number.isNaN(parsed)) {
      onUpdateCartQty(item, parsed);
    }
  };

  return (
    <>
      {zoomed && item.imageUrl && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4"
          onClick={() => setZoomed(false)}
        >
          <div
            className="relative max-w-lg w-full bg-white rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomed(false)}
              className="absolute top-3 right-3 rounded-full bg-white/90 p-1.5 text-slate-700 hover:bg-white shadow cursor-pointer"
              title="Close photo"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={item.imageUrl}
              alt={item.name}
              className="w-full max-h-[75vh] object-contain bg-slate-100"
            />
            <div className="px-4 py-3 border-t border-slate-100">
              <p className="font-semibold text-slate-900 text-sm">{item.name}</p>
              {item.description && (
                <p className="text-xs text-slate-500 mt-0.5">{item.description}</p>
              )}
            </div>
          </div>
        </div>
      )}

      <li className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          {item.imageUrl && (
            <button
              type="button"
              onClick={() => setZoomed(true)}
              className="shrink-0 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 hover:opacity-90 transition-opacity cursor-pointer"
              title={`View larger photo of ${item.name}`}
            >
              <img
                src={item.imageUrl}
                alt={item.name}
                loading="lazy"
                className="w-20 h-20 sm:w-24 sm:h-24 object-cover"
              />
            </button>
          )}
          <div className="space-y-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-slate-900">{item.name}</span>
          {item.isPopular && (
            <span className="text-[11px] font-semibold bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded-full">
              Popular
            </span>
          )}
          {item.isBundle && (
            <span className="text-[11px] font-semibold bg-violet-100 text-violet-800 border border-violet-300 px-2 py-0.5 rounded-full">
              Combo Package
            </span>
          )}
          {(item.leadTimeDays ?? 0) > 0 && (
            <span className="text-[11px] font-medium bg-sky-50 text-sky-800 border border-sky-200 px-2 py-0.5 rounded-full">
              Needs {item.leadTimeDays}{" "}
              {item.leadTimeDays === 1 ? "day" : "days"}&apos; notice
            </span>
          )}
          {item.price !== undefined && item.price !== null && (
            <span className="text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded">
              {/* Prefix with "avg" when graduated tiers span multiple price bands */}
              {qtyInCart > 0 && pricing?.breakdown ? "avg " : ""}$
              {unitPrice.toFixed(2)} {item.priceUnit || "per tray"}
            </span>
          )}
          {(item.minQuantity ?? 0) > 0 && (
            <span className="text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded">
              Min qty: {item.minQuantity}
            </span>
          )}
          {maxQty !== undefined && (
            <span className="text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200 px-2 py-0.5 rounded">
              Max qty: {maxQty}
            </span>
          )}
          {(item.dietaryTags || []).map((tag) => (
            <span
              key={tag}
              className="text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded"
            >
              {tag}
            </span>
          ))}
          {(item.optionalDietaryTags || []).map((tag) => (
            <span
              key={`opt-${tag}`}
              className="text-xs font-medium bg-sky-50 text-sky-800 border border-dashed border-sky-300 px-2 py-0.5 rounded"
              title="Available upon request"
            >
              {formatOptionalDietaryTag(tag)}
            </span>
          ))}
          {item.defaultSpiceLevel && (
            <span className="text-xs font-medium bg-orange-50 text-orange-800 border border-orange-200 px-2 py-0.5 rounded">
              Default spice: {item.defaultSpiceLevel}
            </span>
          )}
        </div>

        {item.description && (
          <p className="text-sm text-slate-500">{item.description}</p>
        )}
        {item.isBundle && item.bundleIncludes && (
          <p className="text-xs text-violet-800 bg-violet-50 border border-violet-200 rounded-md px-2.5 py-1 inline-block">
            <strong>Includes:</strong> {item.bundleIncludes}
          </p>
        )}

        {item.priceTiers && item.priceTiers.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {[...item.priceTiers]
              .sort((a, b) => a.minQty - b.minQty)
              .map((tier, idx) => (
              <span
                key={idx}
                className="text-[11px] bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded"
              >
                {tier.minQty}+ qty: ${tier.unitPrice.toFixed(2)}{" "}
                {item.priceUnit || "per tray"}
              </span>
            ))}
          </div>
        )}
          </div>
        </div>

      <div className="shrink-0">
        {qtyInCart === 0 ? (
          <button
            type="button"
            onClick={() => onUpdateCartQty(item, minQty)}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add {minQty > 1 ? `(${minQty})` : ""}
          </button>
        ) : (
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() =>
                // Drop straight to 0 when decrementing at or below minQty so the item is removed
                onUpdateCartQty(item, qtyInCart <= minQty ? 0 : qtyInCart - 1)
              }
              className="p-1 rounded bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
              title="Decrease quantity"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <input
              type="number"
              min={minQty}
              max={maxQty}
              value={draftQty ?? String(qtyInCart)}
              onFocus={() => setDraftQty(String(qtyInCart))}
              onChange={(e) => setDraftQty(e.target.value)}
              onBlur={commitDraftQty}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  // Blur triggers commitDraftQty once instead of double-committing
                  e.currentTarget.blur();
                } else if (e.key === "Escape") {
                  // Discard the buffered value before blurring so commitDraftQty is a no-op
                  setDraftQty(null);
                  e.currentTarget.blur();
                }
              }}
              className="w-12 text-center text-sm font-semibold bg-transparent focus:outline-none"
            />
            <button
              type="button"
              disabled={atMax}
              onClick={() => onUpdateCartQty(item, qtyInCart + 1)}
              className="p-1 rounded bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              title={
                atMax
                  ? `Maximum quantity (${maxQty}) reached`
                  : "Increase quantity"
              }
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </li>
    </>
  );
}
