/**
 * @file Entry component for the Orders admin page. Subscribes to live order,
 * customer, and menu data, and coordinates filtering, creation, inline editing,
 * and receipt printing.
 */
import { useMemo, useState } from "react";
import { X } from "lucide-react";
import type { OrderStatus } from "../../../types/order";
import CreateOrderForm from "./CreateOrderForm";
import OrderCard from "./OrderCard";
import OrderFilters from "./OrderFilters";
import ReceiptModal from "./ReceiptModal";
import {
  matchesOrderNumber,
  sortOrders,
  type OrderEditPanel,
} from "./orderUtils";
import { useOrdersData } from "./useOrdersData";

interface OrdersAdminProps {
  /** Jumps to the Customers page focused on the given customer ID or UID. */
  onViewCustomer?: (customerId: string) => void;
  /** Optional order number jumped to from a customer's linked orders list. */
  focusedOrderNumber?: string | null;
  /** Clears the focused-order filter to return to the full orders list. */
  onClearFocusedOrder?: () => void;
}

/**
 * Top-level Orders management view combining order creation, filter/search,
 * sorted order cards, and the printable receipt modal.
 *
 * Only one inline edit panel (`discounts`, `payment`, `times`, `accept`, or
 * `cancel-lock`) can be open across the order list at a time via `editingState`.
 */
export default function OrdersAdmin({
  onViewCustomer,
  focusedOrderNumber = null,
  onClearFocusedOrder,
}: OrdersAdminProps) {
  const { orders, customers, menuItems } = useOrdersData();

  const [receiptOrderId, setReceiptOrderId] = useState<string | null>(null);
  // Resolve the modal's order from live Firestore state so edits reflect immediately.
  const receiptOrder = useMemo(
    () => orders.find((o) => o.id === receiptOrderId) || null,
    [orders, receiptOrderId],
  );
  const [activeTab, setActiveTab] = useState<"all" | OrderStatus>("all");
  const [onlyCancelRequests, setOnlyCancelRequests] = useState(false);
  const [orderSearchQuery, setOrderSearchQuery] = useState("");
  const [editingState, setEditingState] = useState<{
    orderId: string;
    panel: OrderEditPanel;
  } | null>(null);

  const handleToggleEditPanel = (orderId: string, panel: OrderEditPanel) => {
    setEditingState((prev) =>
      prev?.orderId === orderId && prev.panel === panel
        ? null
        : { orderId, panel },
    );
  };

  const pendingCancelRequestCount = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.cancelRequested &&
          o.status !== "cancelled" &&
          o.status !== "completed",
      ).length,
    [orders],
  );

  const filteredOrders = useMemo(() => {
    const q = orderSearchQuery.trim().toLowerCase();

    const matched = orders.filter((o) => {
      if (focusedOrderNumber) {
        return matchesOrderNumber(o, focusedOrderNumber);
      }
      if (onlyCancelRequests) {
        if (
          !o.cancelRequested ||
          o.status === "cancelled" ||
          o.status === "completed"
        ) {
          return false;
        }
      }
      if (activeTab !== "all" && o.status !== activeTab) return false;
      if (!q) return true;
      const dishMatch = o.items.some((item) =>
        item.name.toLowerCase().includes(q),
      );
      return (
        matchesOrderNumber(o, q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        (o.deliveryAddress && o.deliveryAddress.toLowerCase().includes(q)) ||
        dishMatch
      );
    });

    return sortOrders(matched);
  }, [
    orders,
    activeTab,
    orderSearchQuery,
    focusedOrderNumber,
    onlyCancelRequests,
  ]);

  const getCount = (status: "all" | OrderStatus) =>
    status === "all"
      ? orders.length
      : orders.filter((o) => o.status === status).length;

  return (
    <>
      {receiptOrder && (
        <ReceiptModal
          order={receiptOrder}
          showEmailOption
          onClose={() => setReceiptOrderId(null)}
        />
      )}

      {/* Hide the main dashboard while printing an open receipt modal. */}
      <main
        className={`max-w-5xl mx-auto px-4 py-8 space-y-8 ${
          receiptOrder ? "print:hidden" : ""
        }`}
      >
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">Orders</h2>
          <p className="text-sm text-slate-500 mt-1">
            Active orders are sorted by delivery/pick-up time. Completed and
            cancelled orders automatically move to the bottom.
          </p>
        </div>

        <CreateOrderForm customers={customers} menuItems={menuItems} />

        <section className="space-y-4">
          {pendingCancelRequestCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-950">
              <span>
                <strong>
                  {pendingCancelRequestCount} pending cancellation{" "}
                  {pendingCancelRequestCount === 1 ? "request" : "requests"}
                </strong>{" "}
                waiting for your approval.
              </span>
              <button
                type="button"
                onClick={() => {
                  if (focusedOrderNumber) onClearFocusedOrder?.();
                  setActiveTab("all");
                  setOnlyCancelRequests((prev) => !prev);
                }}
                className="rounded-lg border border-rose-300 bg-white px-3 py-1 font-semibold text-rose-800 hover:bg-rose-100 cursor-pointer"
              >
                {onlyCancelRequests ? "Show All Orders" : "View Cancel Requests"}
              </button>
            </div>
          )}

          <OrderFilters
            activeTab={activeTab}
            onTabChange={(tab) => {
              if (focusedOrderNumber) onClearFocusedOrder?.();
              setOnlyCancelRequests(false);
              setActiveTab(tab);
            }}
            searchQuery={orderSearchQuery}
            onSearchQueryChange={(val) => {
              if (focusedOrderNumber) onClearFocusedOrder?.();
              setOrderSearchQuery(val);
            }}
            getCount={getCount}
          />

          {focusedOrderNumber && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs text-blue-900">
              <span>
                {filteredOrders.length > 0
                  ? `Showing linked order #${focusedOrderNumber} from customer.`
                  : `Order #${focusedOrderNumber} could not be found (it may have been deleted).`}
              </span>
              <button
                type="button"
                onClick={() => onClearFocusedOrder?.()}
                className="inline-flex items-center gap-1 rounded-md border border-blue-300 bg-white px-2.5 py-1 font-medium text-blue-700 hover:bg-blue-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Show All Orders
              </button>
            </div>
          )}

          {filteredOrders.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500 text-sm">
              No orders found matching your filter.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  menuItems={menuItems}
                  activeEditPanel={
                    editingState?.orderId === order.id
                      ? editingState.panel
                      : null
                  }
                  onToggleEditPanel={(panel) =>
                    handleToggleEditPanel(order.id, panel)
                  }
                  onCloseEditPanel={() => setEditingState(null)}
                  onOpenReceipt={() => setReceiptOrderId(order.id)}
                  onViewCustomer={onViewCustomer}
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
