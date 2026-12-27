/**
 * Card section displaying a single menu category header (with inline rename /
 * display-order editing and delete action) and the list of {@link MenuItemRow}
 * entries belonging to it.
 */
import { useState, type FormEvent } from "react";
import { Check, Pencil, Trash2, X } from "lucide-react";
import type { Category, MenuItem } from "../../../types/menu";
import MenuItemRow from "./MenuItemRow";
import { deleteCategory, updateCategory } from "./menuActions";

/** Props for {@link CategorySection}. */
interface CategorySectionProps {
  /** Category represented by this section. */
  category: Category;
  /** Menu items filtered to this category. */
  items: MenuItem[];
  /** Full category list passed down to inline item edit forms for reassignment. */
  allCategories: Category[];
  /** All menu items, used when warning about non-empty categories on delete. */
  allMenuItems: MenuItem[];
  /** ID of the menu item currently in inline edit mode, if any. */
  editingItemId: string | null;
  /** Callback to enter inline edit mode for the given item ID. */
  onStartEditItem: (itemId: string) => void;
  /** Callback to exit inline edit mode. */
  onCancelEditItem: () => void;
}

/**
 * Renders a category panel containing its item count, inline rename/reorder
 * controls, delete button, and item rows.
 */
export default function CategorySection({
  category,
  items,
  allCategories,
  allMenuItems,
  editingItemId,
  onStartEditItem,
  onCancelEditItem,
}: CategorySectionProps) {
  const [editingCat, setEditingCat] = useState(false);
  const [editName, setEditName] = useState(category.name);
  const [editOrder, setEditOrder] = useState(String(category.displayOrder ?? 1));
  const [savingCat, setSavingCat] = useState(false);

  const startEditCategory = () => {
    setEditName(category.name);
    setEditOrder(String(category.displayOrder ?? 1));
    setEditingCat(true);
  };

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = editName.trim();
    if (!trimmed) {
      alert("Category name cannot be empty.");
      return;
    }
    setSavingCat(true);
    try {
      await updateCategory(category.id, trimmed, Number(editOrder) || 1);
      setEditingCat(false);
    } catch (err) {
      console.error("Failed to update category:", err);
      alert("Could not update category. Please try again.");
    } finally {
      setSavingCat(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
      {/* Category header with item count, inline edit form, and delete button */}
      <div className="bg-slate-100 px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        {editingCat ? (
          <form
            onSubmit={handleSaveCategory}
            className="flex flex-wrap items-center gap-2 w-full"
          >
            <input
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder="Category name"
              className="flex-1 min-w-[160px] rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
              <span>Order:</span>
              <input
                type="number"
                min="0"
                step="1"
                value={editOrder}
                onChange={(e) => setEditOrder(e.target.value)}
                className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </label>
            <button
              type="submit"
              disabled={savingCat}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              Save
            </button>
            <button
              type="button"
              onClick={() => setEditingCat(false)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Cancel
            </button>
          </form>
        ) : (
          <>
            <h3 className="font-semibold text-slate-900 flex items-center gap-2">
              <span>
                {category.name} ({items.length})
              </span>
              <span className="text-[11px] font-medium text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded-full">
                Order #{category.displayOrder ?? 1}
              </span>
            </h3>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={startEditCategory}
                className="text-xs text-slate-600 hover:text-amber-700 inline-flex items-center gap-1 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => deleteCategory(category, allMenuItems)}
                className="text-xs text-slate-500 hover:text-red-600 inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Category
              </button>
            </div>
          </>
        )}
      </div>

      {/* Empty state or list of menu items */}
      {items.length === 0 ? (
        <p className="p-5 text-sm text-slate-500">
          No items in this category yet.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {items.map((item) => (
            <MenuItemRow
              key={item.id}
              item={item}
              categories={allCategories}
              isEditing={editingItemId === item.id}
              onStartEdit={() => onStartEditItem(item.id)}
              onCancelEdit={onCancelEditItem}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
