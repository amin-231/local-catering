/**
 * Main MenuAdmin view orchestrating category creation, menu item creation,
 * and categorized item management with single-row inline editing.
 */
import { useState } from "react";
import AddCategoryForm from "./AddCategoryForm";
import AddMenuItemForm from "./AddMenuItemForm";
import CategorySection from "./CategorySection";
import { useMenuData } from "./useMenuData";

/** Props for {@link MenuAdmin}. */
interface MenuAdminProps {
  /** Signed-in admin email displayed in the page subtitle. */
  userEmail: string | null;
}

/**
 * Admin page for managing menu categories, dishes, quantity bounds, and bulk pricing tiers.
 */
export default function MenuAdmin({ userEmail }: MenuAdminProps) {
  const { categories, menuItems } = useMenuData();
  const [editingItemId, setEditingItemId] = useState<string | null>(null);

  return (
    <main className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      {/* Page header */}
      <div>
        <h2 className="text-2xl font-semibold text-slate-900">
          Menu Management
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Signed in as {userEmail || "Admin"}. Manage categories, dishes,
          min/max quantities, and bulk pricing tiers.
        </p>
      </div>

      {/* Creation forms: append new categories at the end of displayOrder */}
      <AddCategoryForm nextDisplayOrder={categories.length} />

      <AddMenuItemForm categories={categories} />

      {/* Categorized menu listing */}
      <section className="space-y-6">
        {categories.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500 text-sm">
            No categories yet. Add your first category above.
          </div>
        ) : (
          categories.map((cat) => (
            <CategorySection
              key={cat.id}
              category={cat}
              items={menuItems.filter((m) => m.categoryId === cat.id)}
              allCategories={categories}
              allMenuItems={menuItems}
              editingItemId={editingItemId}
              onStartEditItem={setEditingItemId}
              onCancelEditItem={() => setEditingItemId(null)}
            />
          ))
        )}
      </section>
    </main>
  );
}
