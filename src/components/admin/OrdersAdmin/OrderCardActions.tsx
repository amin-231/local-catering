/**
 * @file Action toolbar rendered in the header of each order card for status
 * transitions, cancellation, inline edit toggles, receipt printing, and deletion.
 */
import {
  ArrowRight,
  Ban,
  CheckCircle2,
  ChefHat,
  DollarSign,
  Lock,
  Pencil,
  Printer,
  ShieldAlert,
  ShoppingBasket,
  Tag,
  Trash2,
  Unlock,
} from "lucide-react";
import type { Order } from "../../../types/order";
import { advanceOrderStatus, deleteOrder } from "./orderActions";
import type { OrderEditPanel } from "./orderUtils";

interface OrderCardActionsProps {
  order: Order;
  lockedFromCustomerCancel: boolean;
  activeEditPanel: OrderEditPanel | null;
  onToggleEditPanel: (panel: OrderEditPanel) => void;
  onOpenReceipt: () => void;
}

/**
 * Renders contextual workflow buttons and utility actions for an order card.
 *
 * @param props.order - Target order for status, cancel, and delete actions.
 * @param props.lockedFromCustomerCancel - When true, styles cancellation as an admin override.
 * @param props.activeEditPanel - Highlights whichever inline editor button is currently active.
 * @param props.onToggleEditPanel - Toggles the `"discounts"`, `"payment"`, or `"times"` panel.
 * @param props.onOpenReceipt - Opens the printable receipt modal.
 */
export default function OrderCardActions({
  order,
  lockedFromCustomerCancel,
  activeEditPanel,
  onToggleEditPanel,
  onOpenReceipt,
}: OrderCardActionsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {order.status === "not_yet_accepted" && (
        <button
          type="button"
          onClick={() => onToggleEditPanel("accept")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-white cursor-pointer ${
            activeEditPanel === "accept"
              ? "bg-indigo-800 ring-2 ring-indigo-300"
              : "bg-indigo-600 hover:bg-indigo-700"
          }`}
        >
          Accept Order
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      )}

      {order.status === "accepted" && (
        <>
          <button
            type="button"
            onClick={() => advanceOrderStatus(order, "got_groceries")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-purple-700 cursor-pointer"
          >
            <ShoppingBasket className="w-3.5 h-3.5" />
            Got Needed Groceries
          </button>

          <button
            type="button"
            onClick={() => onToggleEditPanel("cancel-lock")}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
              order.customerCancelPaused
                ? activeEditPanel === "cancel-lock"
                  ? "border-amber-500 bg-amber-200 text-amber-950"
                  : "border-amber-300 bg-amber-100 text-amber-900 hover:bg-amber-200"
                : activeEditPanel === "cancel-lock"
                  ? "border-slate-400 bg-slate-200 text-slate-900"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
            title={
              order.customerCancelPaused
                ? "Online cancellation is paused — click to edit note or re-enable"
                : "Pause/remove the customer's online Cancel button"
            }
          >
            {order.customerCancelPaused ? (
              <Lock className="w-3.5 h-3.5" />
            ) : (
              <Unlock className="w-3.5 h-3.5" />
            )}
            {order.customerCancelPaused ? "Cancel Paused" : "Pause Cancel"}
          </button>
        </>
      )}

      {order.status === "got_groceries" && (
        <button
          type="button"
          onClick={() => advanceOrderStatus(order, "in_progress")}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 cursor-pointer"
        >
          <ChefHat className="w-3.5 h-3.5" />
          Start In Process
        </button>
      )}

      {order.status === "in_progress" && (
        <button
          type="button"
          onClick={() => advanceOrderStatus(order, "completed")}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 cursor-pointer"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          Mark Completed
        </button>
      )}

      {/* Hide cancellation once an order is completed or already cancelled. */}
      {order.status !== "completed" && order.status !== "cancelled" && (
          <button
            type="button"
            onClick={() => onToggleEditPanel("cancel")}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
              activeEditPanel === "cancel"
                ? "border-red-400 bg-red-700 text-white"
                : lockedFromCustomerCancel
                  ? "border-red-300 bg-red-600 text-white hover:bg-red-700"
                  : "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
            }`}
          >
            {lockedFromCustomerCancel ? (
              <ShieldAlert className="w-3.5 h-3.5" />
            ) : (
              <Ban className="w-3.5 h-3.5" />
            )}
            {lockedFromCustomerCancel ? "Admin Cancel" : "Cancel"}
          </button>
        )}

      <button
        type="button"
        onClick={() => onToggleEditPanel("discounts")}
        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
          activeEditPanel === "discounts"
            ? "border-amber-400 bg-amber-100 text-amber-900"
            : "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
        }`}
        title="Edit ordered items, quantities, tags, spice, or discounts"
      >
        <Tag className="w-3.5 h-3.5" />
        Items / Disc
      </button>

      <button
        type="button"
        onClick={onOpenReceipt}
        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        title="Open printable receipt"
      >
        <Printer className="w-3.5 h-3.5" />
        Receipt
      </button>

      <button
        type="button"
        onClick={() => onToggleEditPanel("payment")}
        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
          activeEditPanel === "payment"
            ? "border-emerald-400 bg-emerald-50 text-emerald-800"
            : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
        }`}
      >
        <DollarSign className="w-3.5 h-3.5" />
        Payment
      </button>

      <button
        type="button"
        onClick={() => onToggleEditPanel("times")}
        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
          activeEditPanel === "times"
            ? "border-amber-400 bg-amber-50 text-amber-800"
            : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
        }`}
      >
        <Pencil className="w-3.5 h-3.5" />
        Times
      </button>

      <button
        type="button"
        onClick={() => deleteOrder(order)}
        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
        title="Delete order"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );
}
