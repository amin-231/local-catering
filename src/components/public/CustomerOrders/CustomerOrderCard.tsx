/**
 * @fileoverview Order summary card rendered in the customer's order history.
 */
import { useState } from "react";
import {
  Ban,
  Calendar,
  Clock,
  MapPin,
  Phone,
  PhoneCall,
  Printer,
  RotateCcw,
  Store,
  Truck,
  Undo2,
} from "lucide-react";
import { getCustomerCancelEligibility } from "../../../lib/cancelPolicy";
import { formatDateTime } from "../../../lib/dateUtils";
import {
  CUSTOMER_ORDER_STATUS_META,
  getOrderNumber,
  getOrderTotals,
} from "../../../lib/orderMeta";
import {
  getEffectivePolicy,
  getOrderDateYmd,
} from "../../../lib/scheduleOverrides";
import {
  CUSTOMER_CANCEL_REQUEST_REASONS,
  CUSTOMER_INSTANT_CANCEL_REASONS,
} from "../../../lib/quickOptions";
import { toTelHref, useSiteSettings } from "../../../lib/siteSettings";
import QuickOptionPicker from "../../shared/QuickOptionPicker";
import type { Order } from "../../../types/order";
import {
  cancelCustomerOrder,
  requestCustomerCancellation,
  withdrawCustomerCancelRequest,
} from "./cancelCustomerOrder";

/** Props for {@link CustomerOrderCard}. */
interface CustomerOrderCardProps {
  /** Firestore order record to display. */
  order: Order;
  /** Opens the printable/PDF receipt modal for this order. */
  onOpenReceipt: () => void;
  /** Re-adds available items from this order to the cart and jumps to checkout. */
  onReorder?: (order: Order) => void;
}

/**
 * Displays status and fulfillment badges, contact/address details, itemized
 * dishes with any graduated tier pricing breakdown, notes, and totals.
 */
export default function CustomerOrderCard({
  order,
  onOpenReceipt,
  onReorder,
}: CustomerOrderCardProps) {
  const { businessInfo, policy, scheduleRules } = useSiteSettings();
  const effectivePolicy = getEffectivePolicy(
    policy,
    scheduleRules,
    getOrderDateYmd(order),
  );
  const [cancelling, setCancelling] = useState(false);
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [showInstantCancelForm, setShowInstantCancelForm] = useState(false);
  const [requestReason, setRequestReason] = useState("");
  const [instantCancelReason, setInstantCancelReason] = useState("");
  const badge =
    CUSTOMER_ORDER_STATUS_META[order.status] ||
    CUSTOMER_ORDER_STATUS_META.not_yet_accepted;
  const isDelivery = order.fulfillmentType === "delivery";
  const { subtotal, finalDiscount, deliveryFee, taxAmount } =
    getOrderTotals(order);
  const isActive = order.status !== "completed" && order.status !== "cancelled";
  const cancelEligibility = getCustomerCancelEligibility(
    order,
    undefined,
    effectivePolicy,
  );

  const handleCancelClick = async () => {
    setCancelling(true);
    try {
      const ok = await cancelCustomerOrder(
        order,
        effectivePolicy,
        instantCancelReason,
      );
      if (ok) {
        setShowInstantCancelForm(false);
        setInstantCancelReason("");
      }
    } finally {
      setCancelling(false);
    }
  };

  const handleSubmitRequest = async () => {
    setCancelling(true);
    try {
      const ok = await requestCustomerCancellation(
        order,
        requestReason,
        effectivePolicy,
      );
      if (ok) {
        setShowRequestForm(false);
        setRequestReason("");
      }
    } finally {
      setCancelling(false);
    }
  };

  const handleWithdrawRequest = async () => {
    setCancelling(true);
    try {
      await withdrawCustomerCancelRequest(order);
    } finally {
      setCancelling(false);
    }
  };

  const publicUpdates = (order.changeLog || []).filter((entry) =>
    Boolean(entry.publicNote?.trim()),
  );

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold font-mono text-slate-900">
              Order #{getOrderNumber(order)}
            </span>
            <span
              className={`text-xs font-medium border px-2 py-0.5 rounded-full ${badge.className}`}
            >
              {badge.label}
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
          </div>

          <div className="text-xs text-slate-600 space-y-0.5">
            <p>
              <span className="font-semibold text-slate-800">Ordered For:</span>{" "}
              {order.customerName}
              {order.deliveryAddressLabel
                ? ` (${order.deliveryAddressLabel})`
                : ""}
              {" | "}
              {order.customerPhone}
            </p>
            {isDelivery && order.deliveryAddress && (
              <p className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-blue-500" />
                {order.deliveryAddress}
              </p>
            )}
          </div>
        </div>

        <div className="text-xs text-slate-500 text-right space-y-1.5">
          <p className="inline-flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            {isDelivery ? "Delivery:" : "Pick-up:"}{" "}
            {formatDateTime(order.deliveryDateTime || order.eventDate) ||
              "Not scheduled"}
          </p>
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            {onReorder && (
              <button
                type="button"
                onClick={() => onReorder(order)}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-amber-700 cursor-pointer"
                title="Add these dishes to your cart again"
              >
                <RotateCcw className="w-3 h-3" />
                Reorder
              </button>
            )}
            <button
              type="button"
              onClick={onOpenReceipt}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Receipt / PDF
            </button>
          </div>
        </div>
      </div>

      <ul className="divide-y divide-slate-100 border-t border-b border-slate-100 py-1 text-sm">
        {order.items.map((item, idx) => (
          <li
            key={idx}
            className="py-1.5 flex items-center justify-between gap-2"
          >
            <div>
              <span className="text-slate-800">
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
                  -${(item.itemDiscount ?? 0).toFixed(2)} item discount
                </span>
              )}
            </div>
            <span className="font-medium text-slate-900">
              ${item.lineTotal.toFixed(2)}
            </span>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-end justify-between gap-3 text-sm">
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
                <span className="text-emerald-700">
                  {" "}
                  | Discount: -${finalDiscount.toFixed(2)}
                </span>
              )}
              {deliveryFee > 0 && (
                <span> | Delivery: ${deliveryFee.toFixed(2)}</span>
              )}
              {taxAmount > 0 && <span> | Tax: ${taxAmount.toFixed(2)}</span>}
            </p>
          )}
          <p className="font-semibold text-slate-900">
            Total: ${order.totalAmount.toFixed(2)}
          </p>
        </div>
      </div>

      {/* Customer-visible updates posted by the kitchen (private notes are strictly excluded) */}
      {publicUpdates.length > 0 && (
        <div className="rounded-lg bg-blue-50/70 border border-blue-200 px-3.5 py-2.5 text-xs text-blue-950 space-y-1">
          <p className="font-semibold">Order Updates</p>
          <ul className="space-y-1">
            {publicUpdates.map((entry) => (
              <li key={entry.id} className="text-blue-900">
                <span className="font-medium text-blue-700">
                  {formatDateTime(entry.timestamp) || entry.timestamp}:
                </span>{" "}
                {entry.publicNote}
              </li>
            ))}
          </ul>
        </div>
      )}

      {order.status === "cancelled" && order.cancelledAt && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800 space-y-0.5">
          <p className="font-semibold">
            Cancelled on {formatDateTime(order.cancelledAt)}
          </p>
          <p>
            {order.cancelReason || "This order was cancelled."}
            {(order.depositAmount ?? 0) > 0 &&
              (order.depositForfeited
                ? ` Deposit of $${(order.depositAmount ?? 0).toFixed(2)} marked non-refundable (kept).`
                : ` Deposit of $${(order.depositAmount ?? 0).toFixed(2)} marked for refund.`)}
          </p>
        </div>
      )}

      {isActive &&
        !order.cancelRequested &&
        order.cancelRequestDeclined && (
          <div className="rounded-lg bg-slate-50 border border-slate-300 px-3.5 py-2.5 text-xs text-slate-800 space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-slate-900">
                Cancellation Request Declined — Your order is still active
              </p>
              {businessInfo.phone && (
                <a
                  href={toTelHref(businessInfo.phone)}
                  className="inline-flex items-center gap-1 font-semibold text-teal-800 hover:underline"
                >
                  <Phone className="w-3 h-3" />
                  {businessInfo.phone}
                </a>
              )}
            </div>
            {order.cancelRequestDeclineMessage?.trim() ? (
              <p className="text-slate-700">
                <strong>Message from us:</strong>{" "}
                {order.cancelRequestDeclineMessage.trim()}
              </p>
            ) : (
              <p className="text-slate-600">
                Please call us if you have any questions about your order.
              </p>
            )}
          </div>
        )}

      {isActive &&
        (order.cancelRequested ? (
          <div className="rounded-lg bg-amber-50 border border-amber-300 px-3.5 py-3 text-xs text-amber-950 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                Cancellation Requested — Waiting for Approval
              </p>
              <button
                type="button"
                disabled={cancelling}
                onClick={handleWithdrawRequest}
                className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-60 cursor-pointer"
              >
                <Undo2 className="w-3 h-3" />
                Withdraw Request
              </button>
            </div>
            <p className="text-amber-800">
              Your order is <strong>not cancelled yet</strong>. We will review
              your request{order.cancelRequestedAt ? ` (sent ${formatDateTime(order.cancelRequestedAt)})` : ""} and confirm shortly.
            </p>
            {order.cancelRequestReason && (
              <p className="text-[11px] text-amber-900 bg-white/80 border border-amber-200 rounded px-2.5 py-1">
                <strong>Your reason:</strong> {order.cancelRequestReason}
              </p>
            )}
          </div>
        ) : cancelEligibility.mode === "instant" ? (
          showInstantCancelForm ? (
            <div className="rounded-lg border border-red-200 bg-red-50/70 p-3.5 space-y-2.5">
              <p className="text-xs font-semibold text-red-950">
                Cancel Pending Order #{getOrderNumber(order)}?
              </p>
              <p className="text-[11px] text-red-800">
                This order has not been accepted yet, so it will be cancelled
                immediately.
              </p>
              <QuickOptionPicker
                label="Reason (Optional)"
                options={CUSTOMER_INSTANT_CANCEL_REASONS}
                optionsKey="customerInstantCancelReasons"
                value={instantCancelReason}
                onChange={setInstantCancelReason}
                noneLabel="No reason"
                otherLabel="Other"
                placeholder="Write your reason..."
                accent="red"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCancelClick}
                  disabled={cancelling}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
                >
                  <Ban className="w-3.5 h-3.5" />
                  {cancelling ? "Cancelling..." : "Confirm Cancel Order"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowInstantCancelForm(false);
                    setInstantCancelReason("");
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Keep Order
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
              <p className="text-[11px] text-slate-500">
                Not accepted yet — eligible for instant online cancellation.
              </p>
              <button
                type="button"
                onClick={() => setShowInstantCancelForm(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 cursor-pointer"
              >
                <Ban className="w-3.5 h-3.5" />
                Cancel Order
              </button>
            </div>
          )
        ) : cancelEligibility.mode === "request" ? (
          showRequestForm ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 space-y-2.5">
              <p className="text-xs font-semibold text-amber-950">
                Request Cancellation (Requires Approval)
              </p>
              <p className="text-[11px] text-amber-800">
                Because your order is already accepted, submitting this sends a
                request for us to review. Your order stays active until we
                approve it.
              </p>
              <QuickOptionPicker
                label="Reason (Optional)"
                options={CUSTOMER_CANCEL_REQUEST_REASONS}
                optionsKey="customerCancelRequestReasons"
                value={requestReason}
                onChange={setRequestReason}
                noneLabel="No reason"
                otherLabel="Other"
                placeholder="Write your reason..."
                accent="amber"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={handleSubmitRequest}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60 cursor-pointer"
                >
                  <Ban className="w-3.5 h-3.5" />
                  {cancelling ? "Submitting..." : "Submit Cancel Request"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowRequestForm(false);
                    setRequestReason("");
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Keep Order
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
              <p className="text-[11px] text-slate-500">
                Accepted order — cancellation requires our approval.
              </p>
              <button
                type="button"
                onClick={() => setShowRequestForm(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 cursor-pointer"
              >
                <Ban className="w-3.5 h-3.5" />
                Request Cancellation
              </button>
            </div>
          )
        ) : (
          <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5 text-xs text-amber-900 space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold inline-flex items-center gap-1.5">
                <PhoneCall className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                Call to Cancel
              </p>
              {businessInfo.phone && (
                <a
                  href={toTelHref(businessInfo.phone)}
                  className="inline-flex items-center gap-1 font-semibold text-teal-800 hover:underline"
                >
                  <Phone className="w-3 h-3" />
                  {businessInfo.phone}
                </a>
              )}
            </div>
            <ul className="list-disc list-inside space-y-0.5 text-amber-800">
              {cancelEligibility.reasons.map((reason, idx) => (
                <li key={idx}>{reason}</li>
              ))}
            </ul>
          </div>
        ))}
    </div>
  );
}
