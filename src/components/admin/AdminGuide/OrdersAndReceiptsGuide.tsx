/**
 * @fileoverview Plain-English walkthrough of creating orders, moving through
 * order statuses, applying discounts, tracking payments, cancelling safely,
 * and viewing/printing customer receipts.
 */
import {
  ArrowRight,
  ClipboardList,
  DollarSign,
  Pencil,
  Printer,
  ShieldAlert,
  Tag,
} from "lucide-react";
import { useSiteSettings } from "../../../lib/siteSettings";
import GuideSectionCard from "./GuideSectionCard";

/** Props for {@link OrdersAndReceiptsGuide}. */
interface OrdersAndReceiptsGuideProps {
  /** Opens the Orders management page directly from this section. */
  onOpenOrders: () => void;
}

/** Explains every order workflow feature and how to print or save a PDF receipt. */
export default function OrdersAndReceiptsGuide({
  onOpenOrders,
}: OrdersAndReceiptsGuideProps) {
  const { policy } = useSiteSettings();
  return (
    <GuideSectionCard
      id="guide-orders"
      icon={<ClipboardList className="w-5 h-5" />}
      iconBgClass="bg-emerald-100 text-emerald-700"
      title="Orders, Discounts, Payments & Receipts"
      subtitle="Everything you need to take an order, track progress, and print an invoice."
    >
      {/* Creating an order */}
      <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
        <h4 className="font-semibold text-slate-900">
          How to Create an Order Manually
        </h4>
        <ol className="list-decimal list-inside space-y-1 text-xs text-slate-600">
          <li>
            Go to <strong>Orders</strong> and search for a customer by name or
            phone number in the <em>Create New Order</em> box.
          </li>
          <li>
            Set the <strong>Order Date &amp; Time</strong> and the{" "}
            <strong>Pick-up / Delivery Date &amp; Time</strong>.
          </li>
          <li>
            Choose <strong>Payment Status</strong> (<em>Unpaid</em>,{" "}
            <em>Deposit Paid</em>, or <em>Paid in Full</em>) and method (Zelle,
            Cash, Venmo, Check, or Other).
          </li>
          <li>
            Pick <strong>Pick-up</strong> or <strong>Delivery</strong>. For
            delivery, pick one of the customer&apos;s saved addresses (you can
            click <em>Open in Maps</em> to verify it).
          </li>
          <li>
            Add dishes, set quantities (and any optional flat item discount),
            add an optional final order discount or notes, and click{" "}
            <strong>Save Order</strong>.
          </li>
        </ol>
      </div>

      {/* Status progression & sorting */}
      <div className="space-y-2">
        <h4 className="font-semibold text-slate-900">
          Order Progress Steps (Automatic Sorting)
        </h4>
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-medium text-amber-800">
            Not Yet Accepted
          </span>
          <span className="text-slate-400">&rarr;</span>
          <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-medium text-indigo-700">
            Accepted
          </span>
          <span className="text-slate-400">&rarr;</span>
          <span className="rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 font-medium text-purple-700">
            Got Needed Groceries
          </span>
          <span className="text-slate-400">&rarr;</span>
          <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-medium text-blue-700">
            In Process
          </span>
          <span className="text-slate-400">&rarr;</span>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-700">
            Completed
          </span>
        </div>
        <p className="text-xs text-slate-600">
          Upcoming active orders automatically stay at the top (soonest delivery
          first). Completed and cancelled orders automatically move to the
          bottom so today&apos;s work stays easy to see. Every order also gets a
          permanent <strong>#LC-...</strong> order number you can search on both{" "}
          <strong>Orders</strong> and <strong>My Orders</strong> — click a
          customer&apos;s name on any order to open their profile, or click an
          order number inside a customer&apos;s card to jump straight back to
          that order.
        </p>
      </div>

      {/* Action buttons explained */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 p-3.5 space-y-1">
          <p className="font-semibold text-slate-900 inline-flex items-center gap-1.5 text-xs">
            <Tag className="w-3.5 h-3.5 text-amber-600" />
            Discounts (Private Notes vs Receipt Notes)
          </p>
          <p className="text-xs text-slate-600">
            Apply a flat dollar discount to any single item or to the whole
            order. <strong>Internal Discount Notes</strong> are strictly for
            your eyes and are <strong>never</strong> printed on receipts or shown
            to customers. <strong>Order Notes</strong> <em>do</em> appear on the
            receipt.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 p-3.5 space-y-1">
          <p className="font-semibold text-slate-900 inline-flex items-center gap-1.5 text-xs">
            <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
            Payment Tracking
          </p>
          <p className="text-xs text-slate-600">
            Update whether an order is <em>Unpaid</em>, <em>Deposit Paid</em>,
            or <em>Paid in Full</em> anytime. Marking an order{" "}
            <strong>Paid in Full</strong> automatically matches the paid amount
            to the total (and stays updated if you adjust discounts later).
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 p-3.5 space-y-1">
          <p className="font-semibold text-slate-900 inline-flex items-center gap-1.5 text-xs">
            <Pencil className="w-3.5 h-3.5 text-slate-600" />
            Edit Times
          </p>
          <p className="text-xs text-slate-600">
            Click <strong>Times</strong> on an order card to manually fix the
            ordered, accepted, groceries, in-process, completed, or
            delivery/pick-up timestamp if you forgot to tap a button right away.
          </p>
        </div>

        <div className="rounded-xl border border-red-200 bg-red-50/40 p-3.5 space-y-1">
          <p className="font-semibold text-red-900 inline-flex items-center gap-1.5 text-xs">
            <ShieldAlert className="w-3.5 h-3.5 text-red-600" />
            Cancel &amp; Admin Override
          </p>
          <p className="text-xs text-red-800">
            By <strong>default</strong>, there is{" "}
            <strong>no online cancellation after you accept an order</strong>{" "}
            (eligible pending orders under{" "}
            <strong>${policy.maxSelfCancelTotal.toFixed(0)}</strong> and at
            least <strong>{policy.minHoursBeforeEventForSelfCancel} hours</strong>{" "}
            ahead can cancel before acceptance). You can switch to{" "}
            <strong>Hybrid Approval</strong> (Cancel Requests on accepted
            orders) or <strong>Always Call to Cancel</strong> anytime under{" "}
            <strong>Settings → Cancellation Policy</strong> — or pause a single
            order via <strong>Pause Cancel</strong>.
          </p>
        </div>
      </div>

      {/* How to view & print receipts */}
      <div className="rounded-xl bg-slate-900 text-white p-5 space-y-2.5">
        <h4 className="font-semibold inline-flex items-center gap-2 text-sm">
          <Printer className="w-4 h-4 text-amber-400" />
          How to View, Print, or Save a Receipt as PDF
        </h4>
        <ol className="list-decimal list-inside space-y-1 text-xs text-slate-200">
          <li>
            On any order card, click the <strong>Receipt</strong> button.
          </li>
          <li>
            Review the invoice — it shows the order reference number, itemized
            dishes, bulk tier savings, any discounts, deposit paid, balance due,
            and customer order notes (your internal discount notes are hidden).
          </li>
          <li>
            Click <strong>Print / Save PDF</strong> at the top right of the
            popup. In your browser print dialog, pick a printer or choose{" "}
            <strong>Save as PDF</strong> to text or email it to the customer.
          </li>
        </ol>
      </div>

      <button
        type="button"
        onClick={onOpenOrders}
        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
      >
        Open Orders
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </GuideSectionCard>
  );
}
