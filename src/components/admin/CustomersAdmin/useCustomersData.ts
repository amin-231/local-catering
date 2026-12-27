/**
 * Real-time Firestore subscription hook loading customers and orders
 * for the CustomersAdmin view.
 */
import { useEffect, useState } from "react";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "../../../lib/firebase";
import type { Customer } from "../../../types/customer";
import type { Order } from "../../../types/order";

/**
 * Subscribes to the `customers` (ordered alphabetically by name) and `orders`
 * Firestore collections and cleans up listeners on unmount.
 *
 * @returns Live arrays of `customers` and `orders`.
 */
export function useCustomersData() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    // Keep customers sorted A-Z by name at the Firestore query level.
    const unsubCustomers = onSnapshot(
      query(collection(db, "customers"), orderBy("name", "asc")),
      (snapshot) => {
        setCustomers(
          snapshot.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Customer, "id">),
          })),
        );
      },
    );

    // Orders are fetched unsorted and sorted per customer via `sortCustomerOrders`.
    const unsubOrders = onSnapshot(collection(db, "orders"), (snapshot) => {
      setOrders(
        snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Order, "id">),
        })),
      );
    });

    return () => {
      unsubCustomers();
      unsubOrders();
    };
  }, []);

  return { customers, orders };
}
