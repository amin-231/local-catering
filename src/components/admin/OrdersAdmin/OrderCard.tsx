/**
 * @file Summary card for a single catering order, displaying status badges,
 * customer/address info, timeline or inline editors, line items, and totals.
 */
import { useState } from "react";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  History,
  Lock,
  MapPin,
  Store,
  Truck,
  User,
} from "lucide-react";
import { formatPaymentMethodLabel } from "../../../lib/orderMeta";
import {
  getEffectivePolicy,
  getOrderDateYmd,
} from "../../../lib/scheduleOverrides";
import { useSiteSettings } from "../../../lib/siteSettings";
import type { MenuItem } from "../../../types/menu";
import type { Order } from "../../../types/order";
import AcceptOrCancelPauseForm from "./AcceptOrCancelPauseForm";
import CancelOrderPanel from "./CancelOrderPanel";
import EditDiscountsForm from "./EditDiscountsForm";
import EditPaymentForm from "./EditPaymentForm";
import EditTimesForm from "./EditTimesForm";
import OrderCardActions from "./OrderCardActions";
import OrderStatusTimeline from "./OrderStatusTimeline";
import {
  formatDateTime,
  getCustomerCancelEligibility,
  getGoogleMapsSearchUrl,
  getOrderNumber,
  getOrderTotals,
  isBottomOrder,
  type OrderEditPanel,
  PAYMENT_STATUS_OPTIONS,
  STATUS_OPTIONS,
} from "./orderUtils";

interface OrderCardProps {
  order: Order;
  menuItems?: MenuItem[];
  activeEditPanel: OrderEditPanel | null;
  onToggleEditPanel: (panel: OrderEditPanel) => void;
  onCloseEditPanel: () => void;
  onOpenReceipt: () => void;
  /** Opens the Customers page focused on the order's linked customer. */
  onViewCustomer?: (customerId: string) => void;
}

/**
 * Displays an order's details, status controls, and expandable inline editors.
 *
 * Swaps the status timeline with `EditTimesForm` while the `"times"` panel is
 * active; `"discounts"` and `"payment"` editors render above the timeline.
 *
 * @param props.order - Order record to display.
 * @param props.activeEditPanel - Currently open inline editor for this card, or `null`.
 * @param props.onToggleEditPanel - Opens or closes a specific inline edit panel.
 * @param props.onCloseEditPanel - Closes whichever inline edit panel is open.
 * @param props.onOpenReceipt - Opens the printable receipt modal for this order.
 */
export default function OrderCard({
  order,
  menuItems = [],
  activeEditPanel,
  onToggleEditPanel,
  onCloseEditPanel,
  onOpenReceipt,
  onViewCustomer,
}: OrderCardProps) {
  const statusMeta =
    STATUS_OPTIONS.find((s) => s.value === order.status) || STATUS_OPTIONS[0];
  const payMeta =
    PAYMENT_STATUS_OPTIONS.find(
      (p) => p.value === (order.paymentStatus || "unpaid"),
    ) || PAYMENT_STATUS_OPTIONS[0];
  const { policy, scheduleRules } = useSiteSettings();
  const [showChangeLog, setShowChangeLog] = useState(false);
  const changeLog = order.changeLog || [];
  const effectivePolicy = getEffectivePolicy(
    policy,
    scheduleRules,
    getOrderDateYmd(order),
  );
  const isDelivery = order.fulfillmentType === "delivery";
  const cancelEligibility = getCustomerCancelEligibility(
    order,
    undefined,
    effectivePolicy,
  );
  const lockedFromCustomerCancel = cancelEligibility.isGroceriesLocked;
  const isArchivedBottom = isBottomOrder(order.status);

  const {
    subtotal,
    finalDiscount,
    deliveryFee,
    taxAmount,
    depositPaid,
    remainingBalance,
  } = getOrderTotals(order);

  const orderedText =
    formatDateTime(order.orderDateTime) ||
    formatDateTime(order.createdAt) ||
    order.eventDate;
  const cancelledText = formatDateTime(order.cancelledAt);

  return (
    // Visually dim terminal (completed, cancelled) orders sorted to the bottom.
    <div
      className={`bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4 ${
        isArchivedBottom ? "opacity-80" : ""
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            {onViewCustomer && order.customerId ? (
              <button
                type="button"
                onClick={() => onViewCustomer(order.customerId)}
                className="font-semibold text-slate-900 hover:text-blue-700 hover:underline inline-flex items-center gap-1.5 cursor-pointer"
                title="View and edit this customer"
              >
                <User className="w-4 h-4 text-blue-500" />
                {order.customerName}
                <ExternalLink className="w-3 h-3 text-blue-500" />
              </button>
            ) : (
              <span className="font-semibold text-slate-900 inline-flex items-center gap-1.5">
                <User className="w-4 h-4 text-slate-400" />
                {order.customerName}
              </span>
            )}
            <span
              className="text-xs font-mono font-semibold bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded"
              title={`Order Number: #${getOrderNumber(order)} (ID: ${order.id})`}
            >
              #{getOrderNumber(order)}
            </span>
            <span
              className={`text-xs font-medium border px-2 py-0.5 rounded-full ${statusMeta.badgeClass}`}
            >
              {statusMeta.label}
            </span>
            <span
              className={`text-xs font-medium border px-2 py-0.5 rounded-full ${payMeta.badgeClass}`}
            >
              {payMeta.label}
            </span>
            <span
              className={`inline-flex items-center gap-1 text-xs font-medium border px-2 py-0.5 rounded-full ${
                isDelivery
                  ? "bg-blue-50 text-blue-700 border-blue-200"
                  : "bg-slate-100 text-slate-700 border-slate-200"
              }`}
            >
              {isDelivery ? (
                <Truck className="w-3 h-3" />
              ) : (
                <Store className="w-3 h-3" />
              )}
              {isDelivery ? "Delivery" : "Pick-up"}
            </span>
            {order.cancelRequested && !isArchivedBottom && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-rose-100 text-rose-800 border border-rose-300 px-2 py-0.5 rounded-full">
                <Ban className="w-3 h-3" />
                Cancel Requested
              </span>
            )}
            {!cancelEligibility.canSelfCancel && !isArchivedBottom && (
              <span
                title={cancelEligibility.reasons.join(" ")}
                className="inline-flex items-center gap-1 text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full"
              >
                <AlertTriangle className="w-3 h-3" />
                Admin-Only Cancel
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
            <span>{order.customerPhone}</span>
            {order.customerEmail && <span>{order.customerEmail}</span>}
            {orderedText && (
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                Ordered: {orderedText}
              </span>
            )}
          </div>

          {isDelivery && order.deliveryAddress && (
            <div className="flex items-center flex-wrap gap-1.5 text-xs text-slate-600 pt-0.5">
              <MapPin className="w-3.5 h-3.5 text-blue-500 shrink-0" />
              <a
                href={getGoogleMapsSearchUrl(order.deliveryAddress)}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline text-slate-700 hover:text-blue-700 inline-flex items-center gap-1"
                title="Open delivery address in Google Maps"
              >
                {order.deliveryAddressLabel && (
                  <span className="font-medium text-slate-900">
                    {order.deliveryAddressLabel}:
                  </span>
                )}
                <span>{order.deliveryAddress}</span>
                <ExternalLink className="w-3 h-3 text-blue-500" />
              </a>
            </div>
          )}
        </div>

        <OrderCardActions
          order={order}
          lockedFromCustomerCancel={lockedFromCustomerCancel}
          activeEditPanel={activeEditPanel}
          onToggleEditPanel={onToggleEditPanel}
          onOpenReceipt={onOpenReceipt}
        />
      </div>

      {/* Surface cancellation timestamp, admin-override flag, deposit note, and private admin note. */}
      {order.status === "cancelled" && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-800 space-y-2">
          <div className="space-y-1">
            <p className="font-semibold">
              Cancelled on {cancelledText || "recorded date"}
              {order.cancelledByAdminOverride ? " (Admin Override)" : ""}
            </p>
            <p>
              {order.cancelReason || "Order was cancelled."}
              {(order.depositAmount ?? 0) > 0 &&
                (order.depositForfeited
                  ? ` Deposit of $${(order.depositAmount ?? 0).toFixed(2)} marked non-refundable (kept).`
                  : ` Deposit of $${(order.depositAmount ?? 0).toFixed(2)} marked for refund.`)}
            </p>
          </div>
          {activeEditPanel === "edit-cancel-note" ? (
            <CancelOrderPanel
              order={order}
              mode="edit-cancel-note"
              policy={effectivePolicy}
              isGroceriesLocked={lockedFromCustomerCancel}
              onClose={onCloseEditPanel}
            />
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-white/80 border border-slate-200 px-2.5 py-1.5 text-[11px] text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="w-3 h-3 text-slate-500 shrink-0" />
                <span>
                  <strong className="text-slate-900">
                    Private Admin Note (Not on receipt or customer view):
                  </strong>{" "}
                  {order.adminCancelNote?.trim() || "None added yet."}
                </span>
              </span>
              <button
                type="button"
                onClick={() => onToggleEditPanel("edit-cancel-note")}
                className="font-medium text-blue-700 hover:underline cursor-pointer shrink-0"
              >
                {order.adminCancelNote?.trim() ? "Edit Note" : "Add Note"}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Pending customer cancellation request alert with inline Approve / Decline */}
      {order.cancelRequested && !isArchivedBottom && (
        <div className="rounded-xl bg-rose-50 border border-rose-300 p-4 space-y-2.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-rose-950 inline-flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                Customer Requested Cancellation
                {order.cancelRequestedAt
                  ? ` (${formatDateTime(order.cancelRequestedAt)})`
                  : ""}
              </p>
              <p className="text-xs text-rose-800">
                {order.cancelRequestReason?.trim()
                  ? `Reason: "${order.cancelRequestReason.trim()}"`
                  : "No reason provided by customer."}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleEditPanel("approve-cancel")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
              >
                <Ban className="w-3.5 h-3.5" />
                Approve &amp; Cancel Order
              </button>
              <button
                type="button"
                onClick={() => onToggleEditPanel("decline-request")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Decline (Keep Order)
              </button>
            </div>
          </div>
          {(activeEditPanel === "approve-cancel" ||
            activeEditPanel === "decline-request") && (
            <CancelOrderPanel
              order={order}
              mode={activeEditPanel}
              policy={effectivePolicy}
              isGroceriesLocked={lockedFromCustomerCancel}
              onClose={onCloseEditPanel}
            />
          )}
        </div>
      )}

      {!order.cancelRequested &&
        order.cancelRequestDeclined &&
        !isArchivedBottom && (
          <p className="text-[11px] text-slate-700 bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5">
            <span className="font-semibold">
              Cancel request declined
              {order.cancelRequestDeclinedAt
                ? ` (${formatDateTime(order.cancelRequestDeclinedAt)})`
                : ""}
              :
            </span>{" "}
            {order.cancelRequestDeclineMessage?.trim() ||
              "No message sent to customer."}
          </p>
        )}

      {activeEditPanel === "cancel" && (
        <CancelOrderPanel
          order={order}
          mode="cancel"
          policy={effectivePolicy}
          isGroceriesLocked={lockedFromCustomerCancel}
          onClose={onCloseEditPanel}
        />
      )}

      {activeEditPanel === "accept" && (
        <AcceptOrCancelPauseForm
          order={order}
          mode="accept"
          onClose={onCloseEditPanel}
        />
      )}

      {activeEditPanel === "cancel-lock" && (
        <AcceptOrCancelPauseForm
          order={order}
          mode="cancel-lock"
          onClose={onCloseEditPanel}
        />
      )}

      {order.customerCancelPaused &&
        (order.status === "not_yet_accepted" || order.status === "accepted") &&
        activeEditPanel !== "cancel-lock" && (
          <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5">
            <span className="font-semibold">
              Online Cancel Paused (Customer sees Call to Cancel):
            </span>{" "}
            {order.customerCancelPausedNote?.trim() ||
              "No custom reason added."}
          </p>
        )}

      {activeEditPanel === "discounts" && (
        <EditDiscountsForm
          order={order}
          menuItems={menuItems}
          onClose={onCloseEditPanel}
        />
      )}

      {activeEditPanel === "payment" && (
        <EditPaymentForm order={order} onClose={onCloseEditPanel} />
      )}

      {activeEditPanel === "times" ? (
        <EditTimesForm
          order={order}
          isDelivery={isDelivery}
          onClose={onCloseEditPanel}
        />
      ) : (
        <OrderStatusTimeline order={order} isDelivery={isDelivery} />
      )}

      <ul className="divide-y divide-slate-100 border-t border-b border-slate-100 py-1 text-sm">
        {order.items.map((item, idx) => (
          <li
            key={idx}
            className="py-1.5 flex items-center justify-between gap-2"
          >
            <div>
              <span className="text-slate-700">
                {item.name} x {item.quantity}{" "}
                {taxAmount > 0 && item.isTaxable && (
                  <span className="text-[10px] font-medium text-slate-600 bg-slate-100 border border-slate-300 px-1 rounded mr-1">
                    Taxable
                  </span>
                )}
                <span className="text-xs text-slate-400">
                  ({item.tierBreakdown ? "avg " : ""}$
                  {item.appliedUnitPrice.toFixed(2)} {item.priceUnit})
                </span>
              </span>
              {item.tierBreakdown && (
                <p className="text-[11px] text-slate-500">
                  {item.tierBreakdown}
                </p>
              )}
              {(item.tierSavings ?? 0) > 0 && (
                <p className="text-[11px] font-medium text-emerald-700">
                  Tier saved ${(item.tierSavings ?? 0).toFixed(2)}
                </p>
              )}
              {((item.selectedOptionalTags?.length ?? 0) > 0 ||
                item.spiceLevel) && (
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {(item.selectedOptionalTags || []).map((tag) => (
                    <span
                      key={tag}
                      className="text-[10px] font-medium bg-sky-50 text-sky-800 border border-dashed border-sky-300 px-1.5 py-0.5 rounded"
                    >
                      {tag}
                    </span>
                  ))}
                  {item.spiceLevel && (
                    <span className="text-[10px] font-medium bg-orange-50 text-orange-800 border border-orange-200 px-1.5 py-0.5 rounded">
                      Spice: {item.spiceLevel}
                    </span>
                  )}
                </div>
              )}
              {(item.itemDiscount ?? 0) > 0 && (
                <span className="inline-block mt-0.5 text-xs bg-amber-50 text-amber-800 border border-amber-200 px-1.5 py-0.5 rounded">
                  -${(item.itemDiscount ?? 0).toFixed(2)} off
                </span>
              )}
            </div>
            <span className="font-medium text-slate-900">
              ${item.lineTotal.toFixed(2)}
            </span>
          </li>
        ))}
      </ul>

      {/* Internal discount note is visible to admins only and excluded from receipts. */}
      {order.orderDiscountNote && (
        <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5">
          <span className="font-semibold">
            Internal Discount Note (Not on receipt):
          </span>{" "}
          {order.orderDiscountNote}
        </p>
      )}

      {/* Customer-facing notes (included on receipts) alongside computed payment summary. */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="text-xs text-slate-500 space-y-1">
          {order.spiceLevel && (
            <span className="inline-block rounded-full bg-orange-50 text-orange-800 border border-orange-200 px-2 py-0.5 text-[11px] font-medium">
              Spice: {order.spiceLevel}
            </span>
          )}
          <p>{order.notes || "No special notes"}</p>
        </div>
        <div className="text-right space-y-0.5">
          {(finalDiscount > 0 || deliveryFee > 0 || taxAmount > 0) && (
            <p className="text-xs text-slate-600">
              Subtotal: ${subtotal.toFixed(2)}
              {finalDiscount > 0 && (
                <span className="text-amber-700">
                  {" "}
                  | Order Discount: -${finalDiscount.toFixed(2)}
                </span>
              )}
              {deliveryFee > 0 && (
                <span> | Delivery: ${deliveryFee.toFixed(2)}</span>
              )}
              {taxAmount > 0 && <span> | Tax: ${taxAmount.toFixed(2)}</span>}
            </p>
          )}
          <p className="text-xs text-slate-500">
            Paid ({formatPaymentMethodLabel(order.paymentMethod)}):{" "}
            <span className="font-medium text-slate-700">
              ${depositPaid.toFixed(2)}
            </span>{" "}
            | {order.status === "cancelled" ? "Balance Due (Cancelled):" : "Balance Due:"}{" "}
            <span
              className={`font-semibold ${
                remainingBalance > 0 ? "text-red-600" : "text-emerald-700"
              }`}
            >
              ${remainingBalance.toFixed(2)}
            </span>
          </p>
          <p className="text-sm font-semibold text-emerald-700">
            Total: ${order.totalAmount.toFixed(2)}
          </p>
        </div>
      </div>

      {/* Collapsible Admin Change History Log */}
      {changeLog.length > 0 && (
        <div className="border-t border-slate-100 pt-2.5 space-y-2">
          <button
            type="button"
            onClick={() => setShowChangeLog((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <History className="w-3.5 h-3.5 text-slate-400" />
            Change History ({changeLog.length})
            {showChangeLog ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          {showChangeLog && (
            <ul className="space-y-1.5">
              {[...changeLog].reverse().map((entry) => (
                <li
                  key={entry.id}
                  className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-[11px] space-y-0.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-800 uppercase tracking-wide text-[10px]">
                      {entry.section}
                    </span>
                    <span className="text-slate-500">
                      {formatDateTime(entry.timestamp) || entry.timestamp}
                    </span>
                  </div>
                  <p className="text-slate-700">{entry.summary}</p>
                  {entry.reason && (
                    <p className="text-slate-600">
                      <strong>Reason:</strong> {entry.reason}
                    </p>
                  )}
                  {entry.publicNote && (
                    <p className="text-blue-800">
                      <strong>Customer Note (Public):</strong>{" "}
                      {entry.publicNote}
                    </p>
                  )}
                  {entry.privateNote && (
                    <p className="text-slate-700 inline-flex items-center gap-1">
                      <Lock className="w-3 h-3 text-slate-500 shrink-0" />
                      <span>
                        <strong>Private Note (Admin Only):</strong>{" "}
                        {entry.privateNote}
                      </span>
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
