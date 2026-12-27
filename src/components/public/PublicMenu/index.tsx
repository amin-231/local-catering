/**
 * @fileoverview Customer-facing menu page with search, dietary/popular/combo
 * filter pills, collapsible categories, live tiered-pricing cart estimates,
 * and a floating checkout bar.
 */
import { useMemo, useState } from "react";
import {
  ChevronsDownUp,
  ChevronsUpDown,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { normalizeDietaryTagKey } from "../../../lib/quickOptions";
import {
  getShowcaseSlotDef,
  useShowcaseMedia,
} from "../../../lib/showcaseMedia";
import { useSiteSettings } from "../../../lib/siteSettings";
import { loadLocalCustomerPrefs } from "../../../lib/spiceAndPrefs";
import type { Category, MenuItem } from "../../../types/menu";
import ShowcaseImage from "../../shared/ShowcaseImage";
import CartSummaryBar from "./CartSummaryBar";
import CategoryAccordion from "./CategoryAccordion";
import { calculateTieredPricing } from "../../../lib/pricing";

/** Props for {@link PublicMenu}. */
interface PublicMenuProps {
  /** Ordered list of menu categories. */
  categories: Category[];
  /** All publicly available menu items across categories. */
  menuItems: MenuItem[];
  /** Mapping of menu item ID to selected cart quantity. */
  cart: Record<string, number>;
  /** Updates the cart quantity for a menu item. */
  onUpdateCartQty: (item: MenuItem, nextQty: number) => void;
  /** Navigates to the checkout view. */
  onGoToCheckout: () => void;
}

/**
 * Renders the browsable catering menu with search, dynamic dietary filter pills,
 * expand/collapse-all controls, per-category accordions, and a sticky {@link CartSummaryBar}.
 */
export default function PublicMenu({
  categories,
  menuItems,
  cart,
  onUpdateCartQty,
  onGoToCheckout,
}: PublicMenuProps) {
  const { operations } = useSiteSettings();
  const { showcaseMedia } = useShowcaseMedia();
  const menuBannerDef = getShowcaseSlotDef("menu-banner");
  const menuBannerSaved = showcaseMedia["menu-banner"];
  const [savedDietaryPrefs] = useState<string[]>(() =>
    loadLocalCustomerPrefs().dietaryTags,
  );
  const [bypassSavedPrefs, setBypassSavedPrefs] = useState(false);

  // Store only collapsed category IDs so categories default to expanded.
  const [collapsedCategories, setCollapsedCategories] = useState<
    Record<string, boolean>
  >({});
  const [searchQuery, setSearchQuery] = useState("");
  const [onlyPopular, setOnlyPopular] = useState(false);
  const [onlyBundles, setOnlyBundles] = useState(false);
  const [manualDietaryTags, setManualDietaryTags] = useState<string[] | null>(
    null,
  );
  const prefsActive =
    operations.enableCustomerDietaryPrefs &&
    savedDietaryPrefs.length > 0 &&
    !bypassSavedPrefs;
  const selectedDietaryTags = useMemo(
    () => manualDietaryTags ?? (prefsActive ? savedDietaryPrefs : []),
    [manualDietaryTags, prefsActive, savedDietaryPrefs],
  );
  const hasPopular = useMemo(
    () => menuItems.some((m) => m.isPopular),
    [menuItems],
  );
  const hasBundles = useMemo(
    () => menuItems.some((m) => m.isBundle),
    [menuItems],
  );
  const dietaryOptions = useMemo(() => {
    const labelByKey = new Map<string, string>();
    for (const item of menuItems) {
      for (const rawTag of item.dietaryTags || []) {
        const clean = rawTag.trim();
        const key = normalizeDietaryTagKey(clean);
        if (clean && !labelByKey.has(key)) labelByKey.set(key, clean);
      }
      for (const rawTag of item.optionalDietaryTags || []) {
        const clean = rawTag
          .trim()
          .replace(/^can be made\s+/i, "")
          .replace(/\s+option$/i, "")
          .trim();
        const key = normalizeDietaryTagKey(clean);
        if (clean && !labelByKey.has(key)) labelByKey.set(key, clean);
      }
    }
    return Array.from(labelByKey.values()).sort((a, b) => a.localeCompare(b));
  }, [menuItems]);

  const toggleDietaryTag = (tag: string) => {
    const current = selectedDietaryTags;
    const next = current.includes(tag)
      ? current.filter((t) => t !== tag)
      : [...current, tag];
    setManualDietaryTags(next);
    setBypassSavedPrefs(true);
  };

  const resetAllFilters = () => {
    setSearchQuery("");
    setOnlyPopular(false);
    setOnlyBundles(false);
    setManualDietaryTags([]);
    setBypassSavedPrefs(true);
  };

  const categoryNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const cat of categories) map[cat.id] = cat.name;
    return map;
  }, [categories]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (onlyPopular && !item.isPopular) return false;
      if (onlyBundles && !item.isBundle) return false;
      if (selectedDietaryTags.length > 0) {
        // Match either permanent OR optional/on-request tags using normalized keys
        // so selecting "Vegan" includes both "Vegan" and "Can be made Vegan".
        const itemKeys = [
          ...(item.dietaryTags || []),
          ...(item.optionalDietaryTags || []),
        ].map((t) => normalizeDietaryTagKey(t));
        const matchesAll = selectedDietaryTags.every((selected) =>
          itemKeys.includes(normalizeDietaryTagKey(selected)),
        );
        if (!matchesAll) return false;
      }
      if (!q) return true;
      const catName = categoryNameMap[item.categoryId] || "";
      return (
        item.name.toLowerCase().includes(q) ||
        (item.description && item.description.toLowerCase().includes(q)) ||
        (item.bundleIncludes &&
          item.bundleIncludes.toLowerCase().includes(q)) ||
        catName.toLowerCase().includes(q) ||
        [...(item.dietaryTags || []), ...(item.optionalDietaryTags || [])].some(
          (t) => t.toLowerCase().includes(q),
        )
      );
    });
  }, [
    menuItems,
    searchQuery,
    onlyPopular,
    onlyBundles,
    selectedDietaryTags,
    categoryNameMap,
  ]);

  const toggleCategory = (categoryId: string) => {
    setCollapsedCategories((prev) => ({
      ...prev,
      [categoryId]: !prev[categoryId],
    }));
  };

  const expandAll = () => {
    setCollapsedCategories({});
  };

  const collapseAll = () => {
    const next: Record<string, boolean> = {};
    for (const cat of categories) next[cat.id] = true;
    setCollapsedCategories(next);
  };

  const { totalCount, estimatedTotal } = useMemo(() => {
    let count = 0;
    let total = 0;
    for (const [id, qty] of Object.entries(cart)) {
      const found = menuItems.find((m) => m.id === id);
      if (!found || qty <= 0) continue;
      count += qty;
      total += calculateTieredPricing(found, qty).total;
    }
    return { totalCount: count, estimatedTotal: total };
  }, [cart, menuItems]);

  const hasFiltersActive =
    searchQuery.trim() !== "" ||
    onlyPopular ||
    onlyBundles ||
    selectedDietaryTags.length > 0;
  const visibleCategoryCount = categories.filter((cat) =>
    filteredItems.some((m) => m.categoryId === cat.id),
  ).length;

  return (
    <main className="max-w-5xl mx-auto px-4 py-8 sm:py-10 space-y-6 pb-28">
      {/* Compact Editorial Menu Banner */}
      <section className="relative rounded-3xl border border-slate-200 overflow-hidden shadow-sm bg-gradient-to-br from-amber-800 via-amber-700 to-stone-800">
        {menuBannerSaved?.dataUrl ? (
          <>
            <ShowcaseImage
              src={menuBannerSaved.dataUrl}
              alt={menuBannerSaved.alt || menuBannerDef.defaultAlt}
              className="w-full h-52 sm:h-60 object-cover object-center"
              loading="eager"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/40 to-slate-950/15" />
          </>
        ) : (
          <div className="w-full h-44 sm:h-52 bg-gradient-to-br from-amber-700 via-amber-800 to-stone-900" />
        )}
        <div className="absolute inset-0 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-xl">
            <span className="inline-flex items-center rounded-full bg-white/20 backdrop-blur-sm border border-white/25 px-3 py-0.5 text-[11px] font-medium text-amber-50">
              Live Catering Menu
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Our Menu
            </h1>
            <p className="text-xs sm:text-sm text-amber-50/90 leading-relaxed">
              Add dishes below to build your catering order. Bulk pricing tiers
              are applied automatically as quantities increase.
            </p>
          </div>

          {categories.length > 0 && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={expandAll}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/90 backdrop-blur-sm px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-white cursor-pointer"
              >
                <ChevronsUpDown className="w-3.5 h-3.5" />
                Expand All
              </button>
              <button
                type="button"
                onClick={collapseAll}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/90 backdrop-blur-sm px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-white cursor-pointer"
              >
                <ChevronsDownUp className="w-3.5 h-3.5" />
                Collapse All
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Saved Dietary Preference Banner */}
      {prefsActive && manualDietaryTags === null && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900">
          <span>
            Showing dishes matching your saved dietary preference:{" "}
            <strong>{savedDietaryPrefs.join(", ")}</strong> (including dishes
            available on request).
          </span>
          <button
            type="button"
            onClick={() => {
              setBypassSavedPrefs(true);
              setManualDietaryTags([]);
            }}
            className="font-semibold text-emerald-800 underline underline-offset-2 hover:text-emerald-950 cursor-pointer shrink-0"
          >
            Show Full Menu
          </button>
        </div>
      )}

      {/* Search & Filter Bar */}
      {menuItems.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search dishes, ingredients, combos, or categories..."
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-9 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-2 p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                title="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* High-level Highlights Filter (Popular / Combo Packages) */}
          {(hasPopular || hasBundles) && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mr-0.5">
                Highlights:
              </span>
              {hasPopular && (
                <button
                  type="button"
                  onClick={() => setOnlyPopular((prev) => !prev)}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium border cursor-pointer transition-colors ${
                    onlyPopular
                      ? "bg-amber-600 text-white border-amber-600"
                      : "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  Popular
                </button>
              )}
              {hasBundles && (
                <button
                  type="button"
                  onClick={() => setOnlyBundles((prev) => !prev)}
                  className={`rounded-full px-3 py-1 text-xs font-medium border cursor-pointer transition-colors ${
                    onlyBundles
                      ? "bg-violet-600 text-white border-violet-600"
                      : "bg-violet-50 text-violet-800 border-violet-200 hover:bg-violet-100"
                  }`}
                >
                  Combo Packages
                </button>
              )}
              {hasFiltersActive && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="ml-auto text-[11px] font-medium text-slate-500 hover:text-slate-800 underline underline-offset-2 cursor-pointer"
                >
                  Clear All Filters
                </button>
              )}
            </div>
          )}

          {/* High-level Dietary Filter (multi-select — matches permanent or optional tags) */}
          {dietaryOptions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mr-0.5">
                Dietary:
              </span>
              <button
                type="button"
                onClick={() => {
                  setManualDietaryTags([]);
                  setBypassSavedPrefs(true);
                }}
                className={`rounded-full px-3 py-1 text-xs font-medium border cursor-pointer transition-colors ${
                  selectedDietaryTags.length === 0
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                All Diets
              </button>
              {dietaryOptions.map((tag) => {
                const active = selectedDietaryTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleDietaryTag(tag)}
                    className={`rounded-full px-3 py-1 text-xs font-medium border cursor-pointer transition-colors ${
                      active
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
              {!hasPopular && !hasBundles && hasFiltersActive && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="ml-auto text-[11px] font-medium text-slate-500 hover:text-slate-800 underline underline-offset-2 cursor-pointer"
                >
                  Clear All Filters
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {categories.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
          Menu items are being updated. Please check back soon.
        </div>
      ) : visibleCategoryCount === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-3">
          <p className="text-sm text-slate-500">
            No dishes match your search or filter.
          </p>
          {hasFiltersActive && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="rounded-lg border border-slate-300 bg-white px-4 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        categories.map((cat) => {
          const items = filteredItems.filter((m) => m.categoryId === cat.id);
          if (items.length === 0) return null;

          return (
            <CategoryAccordion
              key={cat.id}
              category={cat}
              items={items}
              isOpen={!collapsedCategories[cat.id]}
              cart={cart}
              onToggle={() => toggleCategory(cat.id)}
              onUpdateCartQty={onUpdateCartQty}
            />
          );
        })
      )}

      {totalCount > 0 && (
        <CartSummaryBar
          totalCount={totalCount}
          estimatedTotal={estimatedTotal}
          onGoToCheckout={onGoToCheckout}
        />
      )}
    </main>
  );
}
