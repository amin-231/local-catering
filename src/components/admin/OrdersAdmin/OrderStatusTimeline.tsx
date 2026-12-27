/**
 * @file Compact five-stage timeline showing recorded milestone timestamps and
 * the scheduled delivery or pick-up time for an order.
 */
import {
  Calendar,
  CheckCircle2,
  ChefHat,
  Circle,
  ShoppingBasket,
} from "lucide-react";
import type { Order } from "../../../types/order";
import { formatDateTime } from "./orderUtils";

interface OrderStatusTimelineProps {
  order: Order;
  isDelivery: boolean;
}

/**
 * Displays accepted, groceries, in-process, completed, and delivery/pick-up milestones.
 *
 * @param props.order - Order supplying milestone and fulfillment timestamps.
 * @param props.isDelivery - Labels the final slot `"Delivery"` when true, `"Pick-up"` otherwise.
 */
export default function OrderStatusTimeline({
  order,
  isDelivery,
}: OrderStatusTimelineProps) {
  const acceptedText = formatDateTime(order.acceptedAt);
  const groceriesText = formatDateTime(order.gotGroceriesAt);
  const inProgressText = formatDateTime(order.inProgressAt);
  const completedText = formatDateTime(order.completedAt);
  const deliveryText =
    formatDateTime(order.deliveryDateTime) || order.eventDate;

  return (
    <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="flex items-start gap-2">
          {acceptedText ? (
            <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
          ) : (
            <Circle className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
          )}
          <div className="text-xs">
            <p className="font-semibold text-slate-800">Accepted</p>
            <p className="text-slate-500">
              {acceptedText || "Not yet accepted"}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2">
          {groceriesText ? (
            <ShoppingBasket className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
          ) : (
            <Circle className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
          )}
          <div className="text-xs">
            <p className="font-semibold text-slate-800">Got Groceries</p>
            <p className="text-slate-500">{groceriesText || "Pending"}</p>
          </div>
        </div>

        <div className="flex items-start gap-2">
          {inProgressText ? (
            <ChefHat className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
          ) : (
            <Circle className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
          )}
          <div className="text-xs">
            <p className="font-semibold text-slate-800">In Process</p>
            <p className="text-slate-500">{inProgressText || "Pending"}</p>
          </div>
        </div>

        <div className="flex items-start gap-2">
          {completedText ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <Circle className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
          )}
          <div className="text-xs">
            <p className="font-semibold text-slate-800">Completed</p>
            <p className="text-slate-500">{completedText || "Pending"}</p>
          </div>
        </div>

        <div className="flex items-start gap-2">
          <Calendar className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-semibold text-slate-800">
              {isDelivery ? "Delivery" : "Pick-up"}
            </p>
            <p className="text-slate-500">{deliveryText || "Not scheduled"}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
