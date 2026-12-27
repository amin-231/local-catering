/**
 * @file Real-time Firestore subscription hook loading orders, customers, and
 * menu items for the OrdersAdmin view.
 */
import { useEffect, useState } from "react";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "../../../lib/firebase";
import type { Customer } from "../../../types/customer";
import type { MenuItem } from "../../../types/menu";
import type { Order } from "../../../types/order";

/**
 * Subscribes to live `orders`, `customers`, and `menuItems` collections.
 *
 * Customers and menu items are sorted alphabetically by `name` in Firestore;
 * orders are sorted client-side by `sortOrders` after filtering.
 *
 * @returns Live arrays of `{ orders, customers, menuItems }`.
 */
export function useOrdersData() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);

  useEffect(() => {
    const unsubOrders = onSnapshot(collection(db, "orders"), (snap) => {
      setOrders(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Order, "id">),
        })),
      );
    });

    const unsubCustomers = onSnapshot(
      query(collection(db, "customers"), orderBy("name", "asc")),
      (snap) => {
        setCustomers(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Customer, "id">),
          })),
        );
      },
    );

    const unsubMenu = onSnapshot(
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

    // Unsubscribe from all three Firestore listeners on unmount.
    return () => {
      unsubOrders();
      unsubCustomers();
      unsubMenu();
    };
  }, []);

  return { orders, customers, menuItems };
}
