/**
 * @fileoverview Customer "My Orders" page displaying a live-updating list of the
 * customer's catering orders, separate from saved profile settings.
 */
import { useMemo, useState } from "react";
import { signOut, type User } from "firebase/auth";
import {
  LogOut,
  Search,
  ShieldCheck,
  ShoppingBag,
  User as UserIcon,
} from "lucide-react";
import { auth } from "../../../lib/firebase";
import ReceiptModal from "../../shared/ReceiptModal";
import CustomerOrderCard from "./CustomerOrderCard";
import { matchesOrderNumber, sortOrders } from "../../../lib/orderMeta";
import { useCustomerAccountData } from "./useCustomerAccountData";

import type { Order } from "../../../types/order";

/** Props for {@link CustomerOrders}. */
interface CustomerOrdersProps {
  /** Currently authenticated Firebase customer user. */
  user: User;
  /** Navigates back to the public menu to place another order. */
  onGoToMenu: () => void;
  /** Navigates to the customer's "My Profile & Settings" page. */
  onGoToProfile: () => void;
  /** Navigates to the public Order & Cancellation Policies page. */
  onGoToPolicies: () => void;
  /** Re-adds available items from a past order to the cart. */
  onReorder?: (order: Order) => void;
}

/**
 * Displays the signed-in customer's catering orders sorted with active orders
 * soonest-first and terminal orders at the bottom.
 */
export default function CustomerOrders({
  user,
  onGoToMenu,
  onGoToProfile,
  onGoToPolicies,
  onReorder,
}: CustomerOrdersProps) {
  const { orders, error, loading } = useCustomerAccountData(user);
  const [searchQuery, setSearchQuery] = useState("");
  const [receiptOrderId, setReceiptOrderId] = useState<string | null>(null);
  const receiptOrder = useMemo(
    () => orders.find((o) => o.id === receiptOrderId) || null,
    [orders, receiptOrderId],
  );

  const sortedOrders = useMemo(() => sortOrders(orders), [orders]);
  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sortedOrders;
    return sortedOrders.filter(
      (order) =>
        matchesOrderNumber(order, q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.items.some((item) => item.name.toLowerCase().includes(q)),
    );
  }, [sortedOrders, searchQuery]);

  return (
    <>
      {receiptOrder && (
        <ReceiptModal
          order={receiptOrder}
          onClose={() => setReceiptOrderId(null)}
        />
      )}

      <main
        className={`max-w-4xl mx-auto px-4 py-8 sm:py-10 space-y-7 ${
          receiptOrder ? "print:hidden" : ""
        }`}
      >
      <section className="bg-gradient-to-br from-amber-50/75 via-white to-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="h-12 w-12 rounded-2xl bg-amber-100 text-amber-800 font-bold text-lg flex items-center justify-center shrink-0 uppercase">
            {(user.displayName || user.email || "G").charAt(0)}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              My Orders
            </h1>
            <p className="text-sm text-slate-500">
              Signed in as <span className="font-medium text-slate-700">{user.email}</span>
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onGoToProfile}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <UserIcon className="w-4 h-4" />
            My Profile
          </button>
          <button
            type="button"
            onClick={onGoToMenu}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700 transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            Order More
          </button>
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </section>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-slate-900 inline-flex items-center gap-2">
            Your Orders
            <span className="rounded-full bg-slate-200/80 text-slate-700 text-xs font-semibold px-2.5 py-0.5">
              {sortedOrders.length}
            </span>
          </h2>
          <button
            type="button"
            onClick={onGoToPolicies}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:underline cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            View Order &amp; Cancellation Policies
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500">Loading your orders...</p>
        ) : sortedOrders.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-4 shadow-xs">
            <div className="h-14 w-14 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center mx-auto">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-semibold text-slate-900">
                No orders yet
              </p>
              <p className="text-sm text-slate-500">
                Once you submit a catering request, you can track it right here.
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToMenu}
              className="rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 transition-colors cursor-pointer"
            >
              Browse Menu
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search order #, name, or dish..."
                className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            {filteredOrders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                No orders match &ldquo;{searchQuery.trim()}&rdquo;.
              </div>
            ) : (
              filteredOrders.map((order) => (
                <CustomerOrderCard
                  key={order.id}
                  order={order}
                  onOpenReceipt={() => setReceiptOrderId(order.id)}
                  onReorder={onReorder}
                />
              ))
            )}
          </div>
        )}
      </section>
    </main>
    </>
  );
}
