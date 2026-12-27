/**
 * Reusable dynamic row editor for managing bulk quantity price tiers
 * on menu items (used in both add and inline edit forms).
 */
import { Plus, X } from "lucide-react";
import type { PriceTier } from "../../../types/menu";

/** Props for {@link PriceTiersEditor}. */
interface PriceTiersEditorProps {
  /** Section heading displayed above the tier rows. */
  title: string;
  /** Controlled list of bulk pricing tiers. */
  tiers: PriceTier[];
  /** Callback invoked with the updated tier array on add, edit, or remove. */
  onChange: (next: PriceTier[]) => void;
  /** Optional helper copy shown when there are no tiers. */
  emptyText?: string;
  /** Uses tighter spacing and smaller typography for inline edit forms. */
  compact?: boolean;
  /** Optional Tailwind class override for the outer container. */
  wrapperClassName?: string;
}

/**
 * Controlled editor allowing admins to add, modify, and remove `{ minQty, unitPrice }` tiers.
 */
export default function PriceTiersEditor({
  title,
  tiers,
  onChange,
  emptyText,
  compact = false,
  wrapperClassName = "rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2.5",
}: PriceTiersEditorProps) {
  const handleAdd = () => {
    onChange([...tiers, { minQty: 0, unitPrice: 0 }]);
  };

  const handleUpdate = (
    index: number,
    field: "minQty" | "unitPrice",
    value: string,
  ) => {
    // Coerce cleared or invalid inputs to 0; invalid rows are stripped on save via `cleanTiers`.
    const num = value === "" ? 0 : parseFloat(value);
    onChange(
      tiers.map((row, i) =>
        i === index ? { ...row, [field]: Number.isNaN(num) ? 0 : num } : row,
      ),
    );
  };

  const handleRemove = (index: number) => {
    onChange(tiers.filter((_, i) => i !== index));
  };

  return (
    <div className={wrapperClassName}>
      {/* Section header with add-tier button */}
      <div className="flex items-center justify-between">
        <span
          className={
            compact
              ? "text-xs font-medium text-slate-700"
              : "text-xs font-semibold text-slate-700 uppercase tracking-wide"
          }
        >
          {title}
        </span>
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 hover:text-amber-800 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Tier
        </button>
      </div>

      {/* Empty hint or editable tier rows */}
      {tiers.length === 0 && emptyText ? (
        <p className="text-xs text-slate-500">{emptyText}</p>
      ) : (
        tiers.map((tier, idx) => (
          <div key={idx} className="grid grid-cols-12 gap-2 items-end">
            <div className="col-span-5">
              <label
                className={
                  compact
                    ? "block text-[10px] font-medium text-slate-600 mb-0.5"
                    : "block text-[11px] font-medium text-slate-600 mb-1"
                }
              >
                {compact ? "Min Qty" : "Min Qty for Tier"}
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={tier.minQty || ""}
                onChange={(e) => handleUpdate(idx, "minQty", e.target.value)}
                placeholder={compact ? undefined : "e.g., 5"}
                className={
                  compact
                    ? "w-full rounded-md border border-slate-300 px-2 py-1 text-xs"
                    : "w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                }
              />
            </div>
            <div className="col-span-5">
              <label
                className={
                  compact
                    ? "block text-[10px] font-medium text-slate-600 mb-0.5"
                    : "block text-[11px] font-medium text-slate-600 mb-1"
                }
              >
                Unit Price ($)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={tier.unitPrice || ""}
                onChange={(e) => handleUpdate(idx, "unitPrice", e.target.value)}
                placeholder={compact ? undefined : "e.g., 45.00"}
                className={
                  compact
                    ? "w-full rounded-md border border-slate-300 px-2 py-1 text-xs"
                    : "w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                }
              />
            </div>
            <div className="col-span-2 flex justify-end pb-1">
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                className={
                  compact
                    ? "text-slate-400 hover:text-red-600 cursor-pointer"
                    : "text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                }
                title="Remove tier"
              >
                <X className={compact ? "w-3.5 h-3.5" : "w-4 h-4"} />
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
