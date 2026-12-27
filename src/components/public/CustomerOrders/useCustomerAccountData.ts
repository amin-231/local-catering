/**
 * @fileoverview Hook that syncs the signed-in customer account and subscribes
 * to their catering orders in real time, tagged by `uid` to prevent stale state.
 */
import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import type { User } from "firebase/auth";
import { db } from "../../../lib/firebase";
import { syncCustomerAccount } from "../../../lib/syncCustomer";
import type { Order } from "../../../types/order";

/** Internal hook state tagged with the owning Firebase `uid`. */
interface CustomerOrdersState {
  uid: string | null;
  customerId: string | null;
  orders: Order[];
  error: string | null;
}

/**
 * Resolves the customer's Firestore document ID and attaches an `onSnapshot`
 * listener for orders matching that `customerId`.
 */
export function useCustomerAccountData(user: User) {
  const [state, setState] = useState<CustomerOrdersState>({
    uid: null,
    customerId: null,
    orders: [],
    error: null,
  });

  useEffect(() => {
    let active = true;
    const currentUid = user.uid;

    const init = async () => {
      try {
        const cId = await syncCustomerAccount(user);
        if (!active) return;

        setState({
          uid: currentUid,
          customerId: cId,
          orders: [],
          error: null,
        });
      } catch (err) {
        console.error("Failed to load customer account:", err);
        if (active) {
          setState({
            uid: currentUid,
            customerId: null,
            orders: [],
            error: "Could not load your account details. Please refresh.",
          });
        }
      }
    };

    init();
    return () => {
      active = false;
    };
  }, [user]);

  // Gate the orders listener on the customerId belonging to the active user.
  const activeCustomerId = state.uid === user.uid ? state.customerId : null;

  useEffect(() => {
    if (!activeCustomerId) return;
    const currentUid = user.uid;

    const q = query(
      collection(db, "orders"),
      where("customerId", "==", activeCustomerId),
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const nextOrders = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Order, "id">),
        }));
        setState((prev) =>
          prev.uid === currentUid
            ? { ...prev, orders: nextOrders, error: null }
            : prev,
        );
      },
      (err) => {
        console.error("Failed to subscribe to orders:", err);
        setState((prev) =>
          prev.uid === currentUid
            ? {
                ...prev,
                error: "Could not load your orders. Check Firestore rules.",
              }
            : prev,
        );
      },
    );

    return () => unsub();
  }, [activeCustomerId, user.uid]);

  const isCurrentUser = state.uid === user.uid;
  return {
    orders: isCurrentUser ? state.orders : [],
    error: isCurrentUser ? state.error : null,
    loading: !isCurrentUser,
  };
}
