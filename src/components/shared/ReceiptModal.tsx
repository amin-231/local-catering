/**
 * @file Shared printable invoice/receipt modal used by both Admin Orders and
 * Customer "My Orders". Displays live business contact details, excludes
 * internal admin discount notes, hides modal chrome when printing, and offers
 * an optional backend-only "Email PDF Receipt" flow for admins (never via the
 * owner's personal email client).
 */
import { useState, type FormEvent } from "react";
import { Mail, Printer, Send, X } from "lucide-react";
import { formatDateTime } from "../../lib/dateUtils";
import {
  formatPaymentMethodLabel,
  getOrderNumber,
  getOrderTotals,
  ORDER_STATUS_OPTIONS,
} from "../../lib/orderMeta";
import {
  isReceiptEmailConfigured,
  sendReceiptEmail,
} from "../../lib/receiptEmail";
import { toTelHref, useSiteSettings } from "../../lib/siteSettings";
import BrandLogo from "./BrandLogo";
import type { Order } from "../../types/order";

interface ReceiptModalProps {
  order: Order;
  onClose: () => void;
  /** Shows the backend-only "Email Receipt" panel (enabled for admins). */
  showEmailOption?: boolean;
}

/**
 * Renders an order invoice overlay styled for both screen preview and browser printing.
 * Uses `print:*` Tailwind classes so only the invoice body is printed or saved to PDF.
 */
export default function ReceiptModal({
  order,
  onClose,
  showEmailOption = false,
}: ReceiptModalProps) {
  const { businessInfo, operations } = useSiteSettings();
  const [emailPanelOpen, setEmailPanelOpen] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState(
    order.customerEmail || "",
  );
  const [sending, setSending] = useState(false);
  const [emailFeedback, setEmailFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const {
    subtotal,
    finalDiscount,
    deliveryFee,
    taxAmount,
    depositPaid,
    remainingBalance,
  } = getOrderTotals(order);
  const isDelivery = order.fulfillmentType === "delivery";
  const statusLabel =
    ORDER_STATUS_OPTIONS.find((s) => s.value === order.status)?.label ||
    order.status;
  const emailConfigured = isReceiptEmailConfigured();

  const handleSendEmail = async (e: FormEvent) => {
    e.preventDefault();
    setSending(true);
    setEmailFeedback(null);
    try {
      const result = await sendReceiptEmail({
        to: recipientEmail,
        order,
        businessInfo,
      });
      setEmailFeedback(result);
    } finally {
      setSending(false);
    }
  };

  return (
    // Screen-only backdrop/dialog converts to static full-page layout when printing.
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 print:static print:inset-auto print:bg-white print:p-0">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto print:overflow-visible print:shadow-none print:rounded-none print:max-w-none print:max-h-none">
        {/* Screen-only header toolbar (hidden from printed output). */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4 border-b border-slate-200 print:hidden">
          <h3 className="text-base font-semibold text-slate-900">
            Invoice / Order Receipt
          </h3>
          <div className="flex items-center gap-2">
            {showEmailOption && (
              <button
                type="button"
                onClick={() => {
                  setEmailPanelOpen((prev) => !prev);
                  setEmailFeedback(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100 cursor-pointer"
                title="Send PDF receipt via configured business email service"
              >
                <Mail className="w-4 h-4" />
                Email Receipt
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              title="Close receipt"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Optional Admin Backend Email Panel (never uses personal mailto:) */}
        {showEmailOption && emailPanelOpen && (
          <form
            onSubmit={handleSendEmail}
            className="px-6 py-4 bg-blue-50/60 border-b border-blue-100 space-y-2.5 print:hidden"
          >
            <p className="text-xs font-semibold text-blue-950">
              Send PDF Receipt via Business Email Service
            </p>
            {!emailConfigured && (
              <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 leading-relaxed">
                <strong>Setup needed:</strong> So receipts are never sent from
                your personal email, connect a backend sender (Resend, SendGrid,
                or Firebase Trigger Email extension with a dedicated sender like{" "}
                <code>receipts@yourdomain.com</code>) and set{" "}
                <code>VITE_RECEIPT_EMAIL_ENDPOINT</code> in{" "}
                <code>.env.local</code>. You can still use{" "}
                <strong>Print / Save PDF</strong> anytime.
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="email"
                required
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                placeholder="customer@example.com"
                className="flex-1 min-w-[200px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                disabled={sending || !emailConfigured}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {sending ? "Sending..." : "Send PDF Email"}
              </button>
            </div>
            {emailFeedback && (
              <p
                className={`text-xs rounded-lg px-3 py-2 border ${
                  emailFeedback.ok
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : "bg-red-50 text-red-700 border-red-200"
                }`}
              >
                {emailFeedback.message}
              </p>
            )}
          </form>
        )}

        <div className="p-8 space-y-6 text-slate-900">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
            <div className="space-y-1.5">
              <BrandLogo
                name={businessInfo.businessName}
                logoDataUrl={businessInfo.logoDataUrl}
              />
              <h2 className="text-lg font-bold tracking-tight text-slate-800">
                Invoice / Order Receipt
              </h2>
              <p className="text-xs font-mono text-slate-600">
                Order #: {getOrderNumber(order)}
              </p>
              <p className="text-xs text-slate-500">Status: {statusLabel}</p>
              {(businessInfo.phone ||
                businessInfo.email ||
                businessInfo.pickupArea) && (
                <div className="pt-1 text-[11px] text-slate-500 space-y-0.5">
                  {businessInfo.phone && (
                    <p>
                      Phone:{" "}
                      <a
                        href={toTelHref(businessInfo.phone)}
                        className="hover:underline"
                      >
                        {businessInfo.phone}
                      </a>
                    </p>
                  )}
                  {businessInfo.email && <p>Email: {businessInfo.email}</p>}
                  {businessInfo.pickupArea && (
                    <p>Pick-up Area: {businessInfo.pickupArea}</p>
                  )}
                </div>
              )}
            </div>
            <div className="text-right text-xs text-slate-600 space-y-1">
              <p>
                <span className="font-semibold text-slate-800">Ordered:</span>{" "}
                {formatDateTime(order.orderDateTime) || order.eventDate}
              </p>
              <p>
                <span className="font-semibold text-slate-800">
                  {isDelivery ? "Delivery:" : "Pick-up:"}
                </span>{" "}
                {formatDateTime(order.deliveryDateTime) || order.eventDate}
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">
                Billed To
              </p>
              <p className="font-semibold">{order.customerName}</p>
              <p className="text-slate-600">{order.customerPhone}</p>
              {order.customerEmail && (
                <p className="text-xs text-slate-500">{order.customerEmail}</p>
              )}
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">
                Fulfillment Details
              </p>
              <p className="font-semibold">
                {isDelivery ? "Delivery" : "Customer Pick-up"}
              </p>
              {isDelivery && order.deliveryAddress && (
                <p className="text-slate-600">
                  {order.deliveryAddressLabel
                    ? `${order.deliveryAddressLabel}: `
                    : ""}
                  {order.deliveryAddress}
                </p>
              )}
            </div>
          </div>

          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-300 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="py-2 pr-2">Item</th>
                <th className="py-2 px-2 text-center">Qty</th>
                <th className="py-2 px-2 text-right">Avg Unit</th>
                <th className="py-2 pl-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {order.items.map((item, idx) => (
                <tr key={idx}>
                  <td className="py-2.5 pr-2">
                    <p className="font-medium text-slate-900">
                      {item.name}
                      {taxAmount > 0 && item.isTaxable && (
                        <span className="ml-1.5 text-[10px] font-medium text-slate-500 border border-slate-300 px-1 py-0.2 rounded">
                          Taxable
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.priceUnit}
                      {item.tierBreakdown ? ` (${item.tierBreakdown})` : ""}
                    </p>
                    {(item.tierSavings ?? 0) > 0 && (
                      <p className="text-xs text-emerald-700 font-medium">
                        Tier savings: -${(item.tierSavings ?? 0).toFixed(2)} off
                        regular ${(item.quantity * item.basePrice).toFixed(2)}
                      </p>
                    )}
                    {((item.selectedOptionalTags?.length ?? 0) > 0 ||
                      item.spiceLevel) && (
                      <p className="text-xs text-sky-800 font-medium">
                        {[
                          item.selectedOptionalTags?.length
                            ? `Requested: ${item.selectedOptionalTags.join(", ")}`
                            : "",
                          item.spiceLevel ? `Spice: ${item.spiceLevel}` : "",
                        ]
                          .filter(Boolean)
                          .join(" • ")}
                      </p>
                    )}
                    {(item.itemDiscount ?? 0) > 0 && (
                      <p className="text-xs text-amber-700 font-medium">
                        Item discount: -${(item.itemDiscount ?? 0).toFixed(2)}
                      </p>
                    )}
                  </td>
                  <td className="py-2.5 px-2 text-center">{item.quantity}</td>
                  <td className="py-2.5 px-2 text-right">
                    ${item.appliedUnitPrice.toFixed(2)}
                  </td>
                  <td className="py-2.5 pl-2 text-right font-medium">
                    ${item.lineTotal.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="border-t border-slate-300 pt-4 flex flex-col items-end space-y-1.5 text-sm">
            <div className="w-60 flex justify-between">
              <span className="text-slate-600">Subtotal</span>
              <span className="font-medium">${subtotal.toFixed(2)}</span>
            </div>
            {finalDiscount > 0 && (
              <div className="w-60 flex justify-between text-emerald-700">
                <span>Discount</span>
                <span>-${finalDiscount.toFixed(2)}</span>
              </div>
            )}
            {deliveryFee > 0 && (
              <div className="w-60 flex justify-between text-slate-700">
                <span>Delivery Fee</span>
                <span>${deliveryFee.toFixed(2)}</span>
              </div>
            )}
            {taxAmount > 0 && (
              <div className="w-60 flex justify-between text-slate-700">
                <span>Sales Tax</span>
                <span>${taxAmount.toFixed(2)}</span>
              </div>
            )}
            <div className="w-60 flex justify-between border-t border-slate-200 pt-1.5 font-semibold">
              <span>Order Total</span>
              <span>${order.totalAmount.toFixed(2)}</span>
            </div>
            <div className="w-60 flex justify-between">
              <span className="text-slate-600">
                Paid ({formatPaymentMethodLabel(order.paymentMethod)})
              </span>
              <span className="font-medium text-emerald-700">
                -${depositPaid.toFixed(2)}
              </span>
            </div>
            <div className="w-60 flex justify-between border-t border-slate-200 pt-1.5 text-base font-bold">
              <span>
                {order.status === "cancelled"
                  ? "Balance Due (Cancelled)"
                  : "Balance Due"}
              </span>
              <span
                className={
                  remainingBalance > 0 ? "text-red-600" : "text-emerald-700"
                }
              >
                ${remainingBalance.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Customer-visible notes only; internal discount notes are intentionally omitted. */}
          {(order.notes || order.spiceLevel) && (
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 space-y-1">
              {order.spiceLevel && (
                <p>
                  <span className="font-semibold text-slate-800">
                    Spice Level:{" "}
                  </span>
                  {order.spiceLevel}
                </p>
              )}
              {order.notes && (
                <p>
                  <span className="font-semibold text-slate-800">
                    Order Notes:{" "}
                  </span>
                  {order.notes}
                </p>
              )}
            </div>
          )}

          {order.status === "cancelled" && (
            <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-800 space-y-0.5">
              <p className="font-semibold">
                Order Cancelled
                {order.cancelledAt
                  ? ` on ${formatDateTime(order.cancelledAt)}`
                  : ""}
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

          {operations.paymentInstructions.trim() && (
            <div className="rounded-lg bg-emerald-50/60 border border-emerald-200 p-3 text-xs text-emerald-950">
              <span className="font-semibold">Payment Instructions: </span>
              {operations.paymentInstructions.trim()}
            </div>
          )}

          <div className="border-t border-slate-200 pt-4 text-[11px] text-slate-500 text-center space-y-1">
            {operations.receiptFooterNote.trim() && (
              <p className="font-medium text-slate-700">
                {operations.receiptFooterNote.trim()}
              </p>
            )}
            <p>
              Online cancellation is available only for eligible orders before
              groceries are purchased. Once groceries or materials are
              purchased, orders must be cancelled by phone and deposits are
              non-refundable to cover ingredient and prep costs. If we ever
              cancel your order, any payment or deposit is refunded 100%.
            </p>
            <p className="text-[10px] text-slate-400">
              Full details: see Order, Cancellation &amp; Refund Policies on our
              website.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
