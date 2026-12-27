/**
 * Real-time Firestore subscription hook loading menu categories and menu items
 * for the MenuAdmin view.
 */
import { useEffect, useState } from "react";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "../../../lib/firebase";
import type { Category, MenuItem } from "../../../types/menu";

/**
 * Subscribes to `categories` (ordered by `displayOrder` ascending) and `menuItems`
 * (ordered alphabetically by `name`), unsubscribing automatically on unmount.
 *
 * @returns Live arrays of `categories` and `menuItems`.
 */
export function useMenuData() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);

  useEffect(() => {
    // Preserve admin-configured category ordering.
    const unsubCats = onSnapshot(
      query(collection(db, "categories"), orderBy("displayOrder", "asc")),
      (snap) => {
        setCategories(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Category, "id">),
          })),
        );
      },
    );

    // Display menu items alphabetically within each category section.
    const unsubItems = onSnapshot(
      query(collection(db, "menuItems"), orderBy("name", "asc")),
      (snap) => {
        setMenuItems(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<MenuItem, "id">),
          })),
        );
      },
    );

    return () => {
      unsubCats();
      unsubItems();
    };
  }, []);

  return { categories, menuItems };
}
