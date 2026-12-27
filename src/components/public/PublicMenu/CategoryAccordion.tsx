/**
 * @fileoverview Collapsible accordion panel that groups public menu items
 * under a single category header.
 */
import { ChevronDown, ChevronUp } from "lucide-react";
import type { Category, MenuItem } from "../../../types/menu";
import MenuItemRow from "./MenuItemRow";

/** Props for {@link CategoryAccordion}. */
interface CategoryAccordionProps {
  /** Menu category metadata displayed in the accordion header. */
  category: Category;
  /** Menu items belonging to this category. */
  items: MenuItem[];
  /** Whether the category's item list is currently expanded. */
  isOpen: boolean;
  /** Mapping of menu item ID to current cart quantity. */
  cart: Record<string, number>;
  /** Toggles this category's expanded/collapsed state. */
  onToggle: () => void;
  /** Updates the cart quantity for a given menu item. */
  onUpdateCartQty: (item: MenuItem, nextQty: number) => void;
}

/**
 * Renders a category header button with item count and, when expanded, a list
 * of {@link MenuItemRow} entries.
 */
export default function CategoryAccordion({
  category,
  items,
  isOpen,
  cart,
  onToggle,
  onUpdateCartQty,
}: CategoryAccordionProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
      <button
        type="button"
        onClick={onToggle}
        className="w-full bg-slate-100 hover:bg-slate-200/70 px-5 py-3.5 border-b border-slate-200 flex items-center justify-between text-left cursor-pointer transition-colors"
      >
        <div className="flex items-center gap-2">
          <h2 className="font-semibold text-slate-900">{category.name}</h2>
          <span className="text-xs font-medium text-slate-500">
            ({items.length} {items.length === 1 ? "item" : "items"})
          </span>
        </div>
        {isOpen ? (
          <ChevronUp className="w-5 h-5 text-slate-600" />
        ) : (
          <ChevronDown className="w-5 h-5 text-slate-600" />
        )}
      </button>

      {isOpen && (
        <ul className="divide-y divide-slate-100">
          {items.map((item) => (
            <MenuItemRow
              key={item.id}
              item={item}
              qtyInCart={cart[item.id] || 0}
              onUpdateCartQty={onUpdateCartQty}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
