/**
 * Inline edit form rendered inside a {@link MenuItemRow} to modify an existing
 * menu item's category, pricing, quantity limits, tags, bulk tiers, and availability.
 */
import { useState, type FormEvent } from "react";
import { Check, ExternalLink, X } from "lucide-react";
import {
  DIETARY_TAG_OPTIONS,
  OPTIONAL_DIETARY_TAG_OPTIONS,
  PRICE_UNIT_OPTIONS,
} from "../../../lib/quickOptions";
import type { Category, MenuItem, PriceTier } from "../../../types/menu";
import DietaryTagsPicker from "../../shared/DietaryTagsPicker";
import QuickOptionPicker from "../../shared/QuickOptionPicker";
import SpiceLevelSlider from "../../shared/SpiceLevelSlider";
import DishPhotoPicker from "./DishPhotoPicker";
import PriceTiersEditor from "./PriceTiersEditor";
import { updateMenuItem } from "./menuActions";

/** Props for {@link EditMenuItemForm}. */
interface EditMenuItemFormProps {
  /** Existing menu item whose fields seed the form. */
  item: MenuItem;
  /** All available categories for optional reassignment. */
  categories: Category[];
  /** Callback invoked after saving or canceling to exit edit mode. */
  onClose: () => void;
}

/**
 * Renders an inline form initialized from `item` and persists changes via `updateMenuItem`.
 */
export default function EditMenuItemForm({
  item,
  categories,
  onClose,
}: EditMenuItemFormProps) {
  const [editCategoryId, setEditCategoryId] = useState(item.categoryId);
  const [editName, setEditName] = useState(item.name);
  const [editDescription, setEditDescription] = useState(
    item.description || "",
  );
  const [editPrice, setEditPrice] = useState(
    item.price !== undefined ? String(item.price) : "",
  );
  const [editPriceUnit, setEditPriceUnit] = useState(
    item.priceUnit || "per tray",
  );
  const [editMinQty, setEditMinQty] = useState(
    item.minQuantity !== undefined ? String(item.minQuantity) : "",
  );
  const [editMaxQty, setEditMaxQty] = useState(
    item.maxQuantity !== undefined ? String(item.maxQuantity) : "",
  );
  const [editDietaryTags, setEditDietaryTags] = useState(() =>
    // Display stored dietary tag array as a comma-separated string for editing.
    (item.dietaryTags || []).join(", "),
  );
  const [editOptionalDietaryTags, setEditOptionalDietaryTags] = useState(() =>
    (item.optionalDietaryTags || []).join(", "),
  );
  const [editDefaultSpiceLevel, setEditDefaultSpiceLevel] = useState(
    () => item.defaultSpiceLevel || "",
  );
  const [editIsPopular, setEditIsPopular] = useState(Boolean(item.isPopular));
  const [editLeadTimeDays, setEditLeadTimeDays] = useState(
    item.leadTimeDays !== undefined ? String(item.leadTimeDays) : "",
  );
  const [editIsBundle, setEditIsBundle] = useState(Boolean(item.isBundle));
  const [editIsTaxable, setEditIsTaxable] = useState(Boolean(item.isTaxable));
  const [editBundleIncludes, setEditBundleIncludes] = useState(
    item.bundleIncludes || "",
  );
  const [editImageId, setEditImageId] = useState(item.imageId || "");
  const [editImageUrl, setEditImageUrl] = useState(item.imageUrl || "");
  const [editTiers, setEditTiers] = useState<PriceTier[]>(() =>
    // Clone the array so edits don't mutate the item prop before saving.
    item.priceTiers ? [...item.priceTiers] : [],
  );
  const [editAvailable, setEditAvailable] = useState(item.isAvailable);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editCategoryId || !editName.trim()) return;

    const saved = await updateMenuItem(item.id, {
      categoryId: editCategoryId,
      name: editName,
      description: editDescription,
      price: editPrice,
      priceUnit: editPriceUnit,
      minQty: editMinQty,
      maxQty: editMaxQty,
      dietaryTags: editDietaryTags,
      optionalDietaryTags: editOptionalDietaryTags,
      defaultSpiceLevel: editDefaultSpiceLevel,
      isPopular: editIsPopular,
      leadTimeDays: editLeadTimeDays,
      isBundle: editIsBundle,
      isTaxable: editIsTaxable,
      bundleIncludes: editBundleIncludes,
      imageId: editImageId,
      imageUrl: editImageUrl,
      tiers: editTiers,
      isAvailable: editAvailable,
    });

    // Only exit edit mode when validation and the Firestore update succeed.
    if (saved) {
      onClose();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {/* Category and item name */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Category
          </label>
          <select
            required
            value={editCategoryId}
            onChange={(e) => setEditCategoryId(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Item Name
          </label>
          <input
            type="text"
            required
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
          />
        </div>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
          <label className="block text-[11px] font-medium text-slate-600">
            Description
          </label>
          <a
            href={`https://www.google.com/search?q=${encodeURIComponent(
              [
                categories.find((c) => c.id === editCategoryId)?.name?.trim() ||
                  "",
                editName.trim(),
                "dish description",
              ]
                .filter(Boolean)
                .join(" "),
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 hover:text-blue-900 hover:underline"
            title="Opens a Google search in a new tab for reference only"
          >
            Look up dish info on Google
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
        <input
          type="text"
          value={editDescription}
          onChange={(e) => setEditDescription(e.target.value)}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
        />
      </div>

      {/* Pricing and order quantity bounds */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Base Price ($)
          </label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={editPrice}
            onChange={(e) => setEditPrice(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
          />
        </div>
        <QuickOptionPicker
          label="Price Unit"
          options={PRICE_UNIT_OPTIONS}
          optionsKey="priceUnits"
          value={editPriceUnit}
          onChange={setEditPriceUnit}
          variant="select"
          placeholder="e.g., per container, per pot"
          accent="amber"
        />
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Min Quantity
          </label>
          <input
            type="number"
            min="1"
            step="1"
            value={editMinQty}
            onChange={(e) => setEditMinQty(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Max Quantity
          </label>
          <input
            type="number"
            min="1"
            step="1"
            value={editMaxQty}
            onChange={(e) => setEditMaxQty(e.target.value)}
            placeholder="No limit"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
          />
        </div>
      </div>

      <DietaryTagsPicker
        label="Permanent Dietary Tags (Always true for this dish)"
        value={editDietaryTags}
        onChange={setEditDietaryTags}
        defaultOptions={DIETARY_TAG_OPTIONS}
        optionsKey="dietaryTags"
        placeholder="e.g., Halal, Soy-Free, High Protein"
        accent="emerald"
        compact
      />

      <DietaryTagsPicker
        label="Optional / Temporary Dietary Tags (Customers can add or remove)"
        value={editOptionalDietaryTags}
        onChange={setEditOptionalDietaryTags}
        defaultOptions={OPTIONAL_DIETARY_TAG_OPTIONS}
        optionsKey="optionalDietaryTags"
        placeholder="e.g., Can be made Keto, Less Ghee option"
        accent="sky"
        compact
      />

      <div className="space-y-2">
        <label className="inline-flex items-center gap-2 text-[11px] font-medium text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(editDefaultSpiceLevel)}
            onChange={(e) =>
              setEditDefaultSpiceLevel(e.target.checked ? "Medium" : "")
            }
            className="rounded border-slate-300"
          />
          Set default spice level (customers can still adjust)
        </label>
        {editDefaultSpiceLevel && (
          <SpiceLevelSlider
            label="Default Spice Level"
            value={editDefaultSpiceLevel}
            onChange={setEditDefaultSpiceLevel}
            compact
          />
        )}
      </div>

      {/* Popular, Lead Time & Combo Package */}
      <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2.5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 sm:items-end">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer pb-1.5">
            <input
              type="checkbox"
              checked={editIsPopular}
              onChange={(e) => setEditIsPopular(e.target.checked)}
              className="rounded border-slate-300"
            />
            Popular Badge
          </label>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer pb-1.5">
            <input
              type="checkbox"
              checked={editIsBundle}
              onChange={(e) => setEditIsBundle(e.target.checked)}
              className="rounded border-slate-300"
            />
            Combo Package
          </label>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer pb-1.5">
            <input
              type="checkbox"
              checked={editIsTaxable}
              onChange={(e) => setEditIsTaxable(e.target.checked)}
              className="rounded border-slate-300"
            />
            Taxable (beverages, rentals)
          </label>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Lead Time (Days)
            </label>
            <input
              type="number"
              min="1"
              step="1"
              value={editLeadTimeDays}
              onChange={(e) => setEditLeadTimeDays(e.target.value)}
              placeholder="None"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1 text-sm"
            />
          </div>
        </div>
        {editIsBundle && (
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              What&apos;s Included in This Combo
            </label>
            <input
              type="text"
              value={editBundleIncludes}
              onChange={(e) => setEditBundleIncludes(e.target.value)}
              placeholder="e.g., Serves 20 • 2 trays Entree, 1 Salad"
              className="w-full rounded-lg border border-violet-200 bg-white px-3 py-1.5 text-sm"
            />
          </div>
        )}
      </div>

      <DishPhotoPicker
        dishName={editName}
        categoryId={editCategoryId}
        categoryName={
          categories.find((c) => c.id === editCategoryId)?.name || ""
        }
        imageId={editImageId}
        imageUrl={editImageUrl}
        onChange={({ imageId, imageUrl }) => {
          setEditImageId(imageId);
          setEditImageUrl(imageUrl);
        }}
        compact
      />

      {/* Compact bulk price tiers editor */}
      <PriceTiersEditor
        title="Bulk Price Tiers"
        tiers={editTiers}
        onChange={setEditTiers}
        compact
        wrapperClassName="rounded-lg border border-slate-200 bg-white p-3 space-y-2"
      />

      <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
        <input
          type="checkbox"
          checked={editAvailable}
          onChange={(e) => setEditAvailable(e.target.checked)}
          className="rounded border-slate-300"
        />
        Available on Public Menu
      </label>

      {/* Save and cancel actions */}
      <div className="flex items-center gap-2 pt-1">
        <button
          type="submit"
          className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-700 cursor-pointer"
        >
          <Check className="w-3.5 h-3.5" />
          Save Changes
        </button>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          Cancel
        </button>
      </div>
    </form>
  );
}
