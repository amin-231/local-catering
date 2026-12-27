/**
 * List row component representing a single menu item inside a {@link CategorySection}.
 * Toggles between read-only summary view and inline {@link EditMenuItemForm}.
 */
import { Pencil, Trash2 } from "lucide-react";
import { isSavedInFirebase } from "../../../lib/imageUtils";
import { formatOptionalDietaryTag } from "../../../lib/quickOptions";
import type { Category, MenuItem } from "../../../types/menu";
import EditMenuItemForm from "./EditMenuItemForm";
import { deleteMenuItem, toggleMenuItemAvailability } from "./menuActions";

/** Props for {@link MenuItemRow}. */
interface MenuItemRowProps {
  /** Menu item to display or edit. */
  item: MenuItem;
  /** Full category list forwarded to {@link EditMenuItemForm}. */
  categories: Category[];
  /** Whether this row is currently in inline edit mode. */
  isEditing: boolean;
  /** Callback to enter inline edit mode. */
  onStartEdit: () => void;
  /** Callback to exit inline edit mode. */
  onCancelEdit: () => void;
}

/**
 * Displays a menu item's name, pricing, quantity badges, visibility state, description,
 * bulk tiers, and quick actions (hide/show, edit, delete).
 */
export default function MenuItemRow({
  item,
  categories,
  isEditing,
  onStartEdit,
  onCancelEdit,
}: MenuItemRowProps) {
  if (isEditing) {
    return (
      <li className="p-5 bg-amber-50/40">
        <EditMenuItemForm
          item={item}
          categories={categories}
          onClose={onCancelEdit}
        />
      </li>
    );
  }

  return (
    <li className="p-5 flex items-start justify-between gap-4">
      <div className="flex items-start gap-3.5 min-w-0">
        {item.imageUrl && (
          <img
            src={item.imageUrl}
            alt={item.name}
            loading="lazy"
            className="w-16 h-16 rounded-lg object-cover border border-slate-200 bg-slate-100 shrink-0"
          />
        )}
        <div className="space-y-1 min-w-0">
        {/* Item title and pricing/availability badges */}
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
          {item.isTaxable && (
            <span
              className="text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-300 px-2 py-0.5 rounded-full"
              title="Sales tax applies to this item when a tax rate is enabled in Settings"
            >
              Taxable
            </span>
          )}
          {(item.leadTimeDays ?? 0) > 0 && (
            <span className="text-[11px] font-medium bg-sky-50 text-sky-800 border border-sky-200 px-2 py-0.5 rounded-full">
              {item.leadTimeDays}d notice
            </span>
          )}
          <span className="text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded">
            ${(item.price ?? 0).toFixed(2)} {item.priceUnit || "per tray"}
          </span>
          {(item.minQuantity ?? 0) > 0 && (
            <span className="text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded">
              Min qty: {item.minQuantity}
            </span>
          )}
          {(item.maxQuantity ?? 0) > 0 && (
            <span className="text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200 px-2 py-0.5 rounded">
              Max qty: {item.maxQuantity}
            </span>
          )}
          {!item.isAvailable && (
            <span className="text-xs font-medium bg-slate-200 text-slate-700 px-2 py-0.5 rounded">
              Hidden
            </span>
          )}
          {(item.dietaryTags || []).map((tag) => (
            <span
              key={tag}
              className="text-[10px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200 px-1.5 py-0.5 rounded"
            >
              {tag}
            </span>
          ))}
          {(item.optionalDietaryTags || []).map((tag) => (
            <span
              key={`opt-${tag}`}
              className="text-[10px] font-medium bg-sky-50 text-sky-800 border border-dashed border-sky-300 px-1.5 py-0.5 rounded"
              title="Available on request"
            >
              {formatOptionalDietaryTag(tag)}
            </span>
          ))}
          {item.defaultSpiceLevel && (
            <span className="text-[10px] font-medium bg-orange-50 text-orange-800 border border-orange-200 px-1.5 py-0.5 rounded">
              Default spice: {item.defaultSpiceLevel}
            </span>
          )}
          {item.imageUrl && (
            <span
              className={`text-[10px] font-medium px-1.5 py-0.5 rounded border ${
                isSavedInFirebase(item.imageUrl)
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-amber-50 text-amber-800 border-amber-200"
              }`}
              title={
                isSavedInFirebase(item.imageUrl)
                  ? "Permanent copy stored inside Firebase Firestore"
                  : "External URL — click Edit and pick a saved photo from your Firebase library instead"
              }
            >
              {isSavedInFirebase(item.imageUrl)
                ? "Photo Saved"
                : "External Photo Link"}
            </span>
          )}
        </div>

        {item.description && (
          <p className="text-sm text-slate-500">{item.description}</p>
        )}
        {item.isBundle && item.bundleIncludes && (
          <p className="text-xs text-violet-800 bg-violet-50 border border-violet-200 rounded px-2.5 py-1 inline-block">
            <strong>Includes:</strong> {item.bundleIncludes}
          </p>
        )}

        {/* Bulk pricing tier chips */}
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

      {/* Quick visibility toggle, edit, and delete controls */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => toggleMenuItemAvailability(item)}
          className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          {item.isAvailable ? "Hide" : "Show"}
        </button>
        <button
          type="button"
          onClick={onStartEdit}
          className="p-2 rounded-lg text-slate-500 hover:text-amber-700 hover:bg-slate-100 cursor-pointer"
          title="Edit item"
        >
          <Pencil className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => deleteMenuItem(item)}
          className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
          title="Delete item"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </li>
  );
}
