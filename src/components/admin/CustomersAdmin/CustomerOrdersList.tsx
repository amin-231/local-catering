/**
 * Compact, read-only list of orders linked to a specific customer, displayed
 * inside an expanded {@link CustomerCard}.
 */
import { Calendar, ExternalLink, Store, Truck } from "lucide-react";
import { getOrderNumber, isBottomOrder } from "../../../lib/orderMeta";
import type { Order } from "../../../types/order";
import { formatDateTime, STATUS_META } from "./customerUtils";

/** Props for {@link CustomerOrdersList}. */
interface CustomerOrdersListProps {
  /** Pre-sorted orders associated with the customer. */
  orders: Order[];
  /** Opens the Orders page focused on the clicked order number. */
  onViewOrder?: (orderNumber: string) => void;
}

/**
 * Renders linked orders with clickable order number, status badge, fulfillment type,
 * scheduled time, item count, and total amount. Completed and cancelled orders are visually dimmed.
 */
export default function CustomerOrdersList({
  orders,
  onViewOrder,
}: CustomerOrdersListProps) {
  return (
    <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-2">
      <p className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
        Linked Orders (Sorted by Delivery / Pick-up Time, Completed & Cancelled at End)
      </p>
      <ul className="divide-y divide-slate-200">
        {orders.map((order) => {
          // Fall back to `not_yet_accepted` styling if an order carries an unrecognized status.
          const statusMeta =
            STATUS_META[order.status] || STATUS_META.not_yet_accepted;
          const isDelivery = order.fulfillmentType === "delivery";
          // Prefer formatted delivery/pick-up timestamp; fall back to plain eventDate string.
          const timeLabel =
            formatDateTime(order.deliveryDateTime) || order.eventDate;

          return (
            <li
              key={order.id}
              className={`py-2 flex flex-wrap items-center justify-between gap-2 text-xs ${
                isBottomOrder(order.status) ? "opacity-65" : ""
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                {onViewOrder ? (
                  <button
                    type="button"
                    onClick={() => onViewOrder(getOrderNumber(order))}
                    className="inline-flex items-center gap-1 font-mono font-semibold text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 px-2 py-0.5 rounded cursor-pointer"
                    title="Open this order in Orders"
                  >
                    #{getOrderNumber(order)}
                    <ExternalLink className="w-3 h-3" />
                  </button>
                ) : (
                  <span className="font-mono font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                    #{getOrderNumber(order)}
                  </span>
                )}
                <span
                  className={`font-medium border px-2 py-0.5 rounded-full ${statusMeta.badgeClass}`}
                >
                  {statusMeta.label}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-600">
                  {isDelivery ? (
                    <Truck className="w-3 h-3 text-blue-500" />
                  ) : (
                    <Store className="w-3 h-3 text-slate-500" />
                  )}
                  {isDelivery ? "Delivery" : "Pick-up"}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
                  <Calendar className="w-3 h-3 text-slate-400" />
                  {timeLabel}
                </span>
                <span className="text-slate-500">
                  ({order.items.length}{" "}
                  {order.items.length === 1 ? "item" : "items"})
                </span>
              </div>
              <span className="font-semibold text-emerald-700">
                ${order.totalAmount.toFixed(2)}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
