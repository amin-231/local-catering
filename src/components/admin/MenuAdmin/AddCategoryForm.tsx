/**
 * Form for adding a new menu category to Firestore at the end of the display order.
 */
import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { addCategory } from "./menuActions";

/** Props for {@link AddCategoryForm}. */
interface AddCategoryFormProps {
  /** Zero-based displayOrder assigned to the newly created category. */
  nextDisplayOrder: number;
}

/**
 * Renders a single-field form for creating a menu category and clears the input on submit.
 */
export default function AddCategoryForm({
  nextDisplayOrder,
}: AddCategoryFormProps) {
  const [newCategoryName, setNewCategoryName] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    // Ignore whitespace-only names that bypass HTML required validation.
    if (!newCategoryName.trim()) return;

    await addCategory(newCategoryName, nextDisplayOrder);
    setNewCategoryName("");
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3"
    >
      <h3 className="text-base font-semibold">Add Category</h3>
      <div className="flex flex-col sm:flex-row gap-3 items-end">
        <div className="flex-1 w-full">
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Category Name
          </label>
          <input
            type="text"
            required
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="e.g., Appetizers, Curries, Sweets"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Category
        </button>
      </div>
    </form>
  );
}
