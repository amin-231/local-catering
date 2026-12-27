/**
 * Form for creating a new menu item with optional quantity bounds, dietary tags,
 * and bulk price tiers.
 */
import { useState, type FormEvent } from "react";
import { ExternalLink, Plus } from "lucide-react";
import {
  DIETARY_TAG_OPTIONS,
  OPTIONAL_DIETARY_TAG_OPTIONS,
  PRICE_UNIT_OPTIONS,
} from "../../../lib/quickOptions";
import type { Category, PriceTier } from "../../../types/menu";
import DietaryTagsPicker from "../../shared/DietaryTagsPicker";
import QuickOptionPicker from "../../shared/QuickOptionPicker";
import SpiceLevelSlider from "../../shared/SpiceLevelSlider";
import DishPhotoPicker from "./DishPhotoPicker";
import PriceTiersEditor from "./PriceTiersEditor";
import { addMenuItem } from "./menuActions";

/** Props for {@link AddMenuItemForm}. */
interface AddMenuItemFormProps {
  /** Available categories used to populate the category selector. */
  categories: Category[];
}

/**
 * Renders the "Add Menu Item" form. Preserves the selected category across submissions
 * for faster bulk entry while resetting all other item fields.
 */
export default function AddMenuItemForm({ categories }: AddMenuItemFormProps) {
  const [itemCategoryId, setItemCategoryId] = useState("");
  const [itemName, setItemName] = useState("");
  const [itemDescription, setItemDescription] = useState("");
  const [itemPrice, setItemPrice] = useState("");
  const [itemPriceUnit, setItemPriceUnit] = useState("per tray");
  const [itemMinQty, setItemMinQty] = useState("");
  const [itemMaxQty, setItemMaxQty] = useState("");
  const [itemDietaryTags, setItemDietaryTags] = useState("");
  const [itemOptionalDietaryTags, setItemOptionalDietaryTags] = useState("");
  const [itemDefaultSpiceLevel, setItemDefaultSpiceLevel] = useState("");
  const [itemIsPopular, setItemIsPopular] = useState(false);
  const [itemLeadTimeDays, setItemLeadTimeDays] = useState("");
  const [itemIsBundle, setItemIsBundle] = useState(false);
  const [itemIsTaxable, setItemIsTaxable] = useState(false);
  const [itemBundleIncludes, setItemBundleIncludes] = useState("");
  const [itemImageId, setItemImageId] = useState("");
  const [itemImageUrl, setItemImageUrl] = useState("");
  const [itemTiers, setItemTiers] = useState<PriceTier[]>([]);

  // Default to the first category whenever the user hasn't picked one yet.
  const effectiveCategoryId = itemCategoryId || categories[0]?.id || "";
  const effectiveCategoryName =
    categories.find((c) => c.id === effectiveCategoryId)?.name || "";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!effectiveCategoryId || !itemName.trim()) return;

    const saved = await addMenuItem({
      categoryId: effectiveCategoryId,
      name: itemName,
      description: itemDescription,
      price: itemPrice,
      priceUnit: itemPriceUnit,
      minQty: itemMinQty,
      maxQty: itemMaxQty,
      dietaryTags: itemDietaryTags,
      optionalDietaryTags: itemOptionalDietaryTags,
      defaultSpiceLevel: itemDefaultSpiceLevel,
      isPopular: itemIsPopular,
      leadTimeDays: itemLeadTimeDays,
      isBundle: itemIsBundle,
      isTaxable: itemIsTaxable,
      bundleIncludes: itemBundleIncludes,
      imageId: itemImageId,
      imageUrl: itemImageUrl,
      tiers: itemTiers,
    });

    // Keep form inputs intact if validation failed inside `addMenuItem` (e.g., maxQty < minQty).
    if (!saved) return;

    setItemName("");
    setItemDescription("");
    setItemPrice("");
    setItemPriceUnit("per tray");
    setItemMinQty("");
    setItemMaxQty("");
    setItemDietaryTags("");
    setItemOptionalDietaryTags("");
    setItemDefaultSpiceLevel("");
    setItemIsPopular(false);
    setItemLeadTimeDays("");
    setItemIsBundle(false);
    setItemIsTaxable(false);
    setItemBundleIncludes("");
    setItemImageId("");
    setItemImageUrl("");
    setItemTiers([]);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4"
    >
      <h3 className="text-base font-semibold">Add Menu Item</h3>

      {/* Category and item name */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Category *
          </label>
          <select
            required
            value={effectiveCategoryId}
            onChange={(e) => setItemCategoryId(e.target.value)}
            disabled={categories.length === 0}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 disabled:bg-slate-100"
          >
            {categories.length === 0 ? (
              <option value="">Add a category first</option>
            ) : (
              categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))
            )}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Item Name *
          </label>
          <input
            type="text"
            required
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            placeholder="e.g., Herb Roasted Chicken"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
          <label className="block text-xs font-medium text-slate-600">
            Description (Optional)
          </label>
          <a
            href={`https://www.google.com/search?q=${encodeURIComponent(
              [effectiveCategoryName.trim(), itemName.trim(), "dish description"]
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
          value={itemDescription}
          onChange={(e) => setItemDescription(e.target.value)}
          placeholder="Brief description of the dish, serving size, or ingredients"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
        />
      </div>

      {/* Pricing and order quantity constraints */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Base Price ($) *
          </label>
          <input
            type="number"
            required
            min="0"
            step="0.01"
            value={itemPrice}
            onChange={(e) => setItemPrice(e.target.value)}
            placeholder="0.00"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <QuickOptionPicker
          label="Price Unit"
          options={PRICE_UNIT_OPTIONS}
          optionsKey="priceUnits"
          value={itemPriceUnit}
          onChange={setItemPriceUnit}
          variant="select"
          placeholder="e.g., per container, per pot"
          accent="amber"
        />

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Min Quantity (Optional)
          </label>
          <input
            type="number"
            min="1"
            step="1"
            value={itemMinQty}
            onChange={(e) => setItemMinQty(e.target.value)}
            placeholder="e.g., 2"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Max Quantity (Optional)
          </label>
          <input
            type="number"
            min="1"
            step="1"
            value={itemMaxQty}
            onChange={(e) => setItemMaxQty(e.target.value)}
            placeholder="No limit"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>
      </div>

      <DietaryTagsPicker
        label="Permanent Dietary Tags (Always true for this dish)"
        helperText="Baked into the recipe itself — cannot be removed (e.g., Vegetarian, Contains Nuts)."
        value={itemDietaryTags}
        onChange={setItemDietaryTags}
        defaultOptions={DIETARY_TAG_OPTIONS}
        optionsKey="dietaryTags"
        placeholder="e.g., Halal, Soy-Free, High Protein"
        accent="emerald"
      />

      <DietaryTagsPicker
        label="Optional / Temporary Dietary Tags (Customers can add or remove)"
        helperText="Optional requests allowed on this dish (e.g., Low Sugar, Can be made Vegan). Permanent tags above always stay fixed."
        value={itemOptionalDietaryTags}
        onChange={setItemOptionalDietaryTags}
        defaultOptions={OPTIONAL_DIETARY_TAG_OPTIONS}
        optionsKey="optionalDietaryTags"
        placeholder="e.g., Can be made Keto, Less Ghee option"
        accent="sky"
      />

      {/* Optional Default Spice Level */}
      <div className="space-y-2">
        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(itemDefaultSpiceLevel)}
            onChange={(e) =>
              setItemDefaultSpiceLevel(e.target.checked ? "Medium" : "")
            }
            className="rounded border-slate-300"
          />
          Set a default <strong>Spice / Hotness Level</strong> for this dish
          (customers can still change it)
        </label>
        {itemDefaultSpiceLevel && (
          <SpiceLevelSlider
            label="Default Spice Level"
            value={itemDefaultSpiceLevel}
            onChange={setItemDefaultSpiceLevel}
            compact
          />
        )}
      </div>

      {/* Highlights: Popular badge, Lead Time Notice & Combo Package */}
      <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 sm:items-end">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer pb-2">
            <input
              type="checkbox"
              checked={itemIsPopular}
              onChange={(e) => setItemIsPopular(e.target.checked)}
              className="rounded border-slate-300"
            />
            Mark as <strong>Popular</strong>
          </label>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer pb-2">
            <input
              type="checkbox"
              checked={itemIsBundle}
              onChange={(e) => setItemIsBundle(e.target.checked)}
              className="rounded border-slate-300"
            />
            <strong>Combo / Bundle Package</strong>
          </label>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer pb-2">
            <input
              type="checkbox"
              checked={itemIsTaxable}
              onChange={(e) => setItemIsTaxable(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>
              <strong>Taxable Item</strong>{" "}
              <span className="text-[11px] font-normal text-slate-500">
                (beverages, rentals)
              </span>
            </span>
          </label>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Lead Time Notice (Days, Optional)
            </label>
            <input
              type="number"
              min="1"
              step="1"
              value={itemLeadTimeDays}
              onChange={(e) => setItemLeadTimeDays(e.target.value)}
              placeholder="e.g., 3"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {itemIsBundle && (
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              What&apos;s Included in This Combo Package
            </label>
            <input
              type="text"
              value={itemBundleIncludes}
              onChange={(e) => setItemBundleIncludes(e.target.value)}
              placeholder="e.g., Serves 20 • 2 trays Entree, 1 Salad, 20 Desserts"
              className="w-full rounded-lg border border-violet-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>
        )}
      </div>

      <DishPhotoPicker
        dishName={itemName}
        categoryId={effectiveCategoryId}
        categoryName={effectiveCategoryName}
        imageId={itemImageId}
        imageUrl={itemImageUrl}
        onChange={({ imageId, imageUrl }) => {
          setItemImageId(imageId);
          setItemImageUrl(imageUrl);
        }}
      />

      {/* Optional bulk pricing tiers */}
      <PriceTiersEditor
        title="Bulk Price Tiers (Optional)"
        tiers={itemTiers}
        onChange={setItemTiers}
        emptyText="No bulk discounts added. Add a tier if unit price drops at a higher minimum quantity."
      />

      <button
        type="submit"
        disabled={categories.length === 0}
        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-5 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        Add Menu Item
      </button>
    </form>
  );
}
