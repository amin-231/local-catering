/**
 * @fileoverview Plain-English Owner's Guide section explaining the customer-facing
 * Order & Cancellation Policies page, why each cancellation rule protects a small
 * catering business, and how to handle phone cancellation requests.
 */
import {
  CalendarX2,
  DollarSign,
  HeartHandshake,
  Lock,
  PhoneCall,
  ShieldCheck,
  ShoppingBasket,
} from "lucide-react";
import { useSiteSettings } from "../../../lib/siteSettings";
import GuideSectionCard from "./GuideSectionCard";

/** Explains what the customer Policies page covers and why it matters to the owner. */
export default function PoliciesGuide() {
  const { policy } = useSiteSettings();
  return (
    <GuideSectionCard
      id="guide-policies"
      icon={<ShieldCheck className="w-5 h-5" />}
      iconBgClass="bg-amber-100 text-amber-700"
      title="Order Policies & Why They Matter"
      subtitle="How the public Policies page protects your time, calendar, and ingredients — while staying fair to customers."
    >
      {/* What it is about */}
      <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
        <h4 className="font-semibold text-slate-900 text-xs">
          What Is the Customer Policies Page About?
        </h4>
        <p className="text-xs text-slate-600 leading-relaxed">
          Your website now has a dedicated <strong>Policies</strong> page in the
          top menu and footer. Before customers submit an order request, it
          clearly explains how confirmation works, how bulk price tiers calculate,
          accepted payment methods, when they can cancel online vs. when they
          must call you, how changes work, allergy notes, and how you protect
          their contact info.
        </p>
      </div>

      {/* Why each rule exists */}
      <div className="space-y-2.5">
        <h4 className="font-semibold text-slate-900 text-xs">
          Why These Cancellation Limits Are Important for You
        </h4>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 space-y-1">
            <p className="font-semibold text-amber-900 inline-flex items-center gap-1.5 text-xs">
              <DollarSign className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              Large orders (${policy.maxSelfCancelTotal.toFixed(0)}+)
            </p>
            <p className="text-xs text-amber-900/80">
              Big orders require extra planning, cooking space, and sometimes
              turning away smaller families. Blocking instant online cancel
              prevents sudden major revenue loss without a conversation.
            </p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 space-y-1">
            <p className="font-semibold text-amber-900 inline-flex items-center gap-1.5 text-xs">
              <CalendarX2 className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              After You Accept an Order
            </p>
            <p className="text-xs text-amber-900/80">
              By default, once you accept an order, the online Cancel button
              disappears so confirmed bookings stay locked unless the customer
              calls you (or you turn on Hybrid Approval).
            </p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 space-y-1">
            <p className="font-semibold text-amber-900 inline-flex items-center gap-1.5 text-xs">
              <PhoneCall className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              Short Notice (Under {policy.minHoursBeforeEventForSelfCancel}{" "}
              Hours)
            </p>
            <p className="text-xs text-amber-900/80">
              Within 2 days of an event, prep schedules and shopping lists are
              already locked in. Talking directly lets you confirm what has
              already started before cancelling.
            </p>
          </div>

          <div className="rounded-xl border border-red-200 bg-red-50/50 p-3.5 space-y-1">
            <p className="font-semibold text-red-900 inline-flex items-center gap-1.5 text-xs">
              <ShoppingBasket className="w-3.5 h-3.5 text-red-600 shrink-0" />
              After Groceries Are Purchased
            </p>
            <p className="text-xs text-red-800">
              Money has already been spent on fresh ingredients and trays.
              Customers cannot self-cancel, and if you cancel as Admin, the app
              asks whether to keep any deposit as non-refundable.
            </p>
          </div>
        </div>
      </div>

      {/* Default Scenario & Switching Modes */}
      <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-2.5">
        <p className="font-semibold text-indigo-950 inline-flex items-center gap-1.5 text-xs">
          <Lock className="w-4 h-4 text-indigo-700 shrink-0" />
          Cancellation Scenarios (Default: No Cancel After Accepting)
        </p>
        <p className="text-xs text-indigo-900">
          By <strong>default</strong>, customers{" "}
          <strong>cannot cancel online after you accept an order</strong>. You
          can switch permanently between 3 scenarios anytime in{" "}
          <strong>Settings → Cancellation Policy</strong>:
        </p>
        <ol className="list-decimal list-inside space-y-1.5 text-xs text-indigo-900">
          <li>
            <strong>Cancel Before Accepting Only (Default):</strong> Customers
            can cancel online <em>only</em> while an order is Pending
            Confirmation (within your limits). Once accepted, the Cancel button
            disappears and they must call you.
          </li>
          <li>
            <strong>Hybrid Approval:</strong> Instant cancel while Pending
            Confirmation. Once accepted (before groceries &amp; within limits),
            customers can submit a <strong>Request Cancellation</strong> so you
            see a rose <strong>Cancel Requested</strong> banner at the top of{" "}
            <strong>Orders</strong> with <strong>Approve &amp; Cancel</strong>{" "}
            and <strong>Decline (Keep Order)</strong>.
          </li>
          <li>
            <strong>Always Call to Cancel:</strong> Turns off all online
            cancellation and requests (great for holiday rushes, or
            wedding weekends).
          </li>
        </ol>
        <p className="text-[11px] text-indigo-800 border-t border-indigo-200 pt-2">
          <strong>Per-order override:</strong> Even when online cancellation is
          turned on, you can still check{" "}
          <em>Pause / remove online Cancel button</em> when accepting an order
          (or click <strong>Pause Cancel</strong> later) to lock one specific
          order.
        </p>
      </div>

      {/* How it builds trust + how to handle calls */}
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-2">
        <p className="font-semibold text-emerald-900 inline-flex items-center gap-1.5 text-xs">
          <HeartHandshake className="w-4 h-4 text-emerald-700 shrink-0" />
          Why Sharing Policies Upfront Helps Customers Too
        </p>
        <ul className="list-disc list-inside space-y-1 text-xs text-emerald-900/90">
          <li>
            <strong>No surprises (clear refund table):</strong> The customer
            Policies page separates <em>cancelling online</em> from{" "}
            <em>getting a deposit refund</em> using a simple scenario table —
            including a 100% refund promise if you ever have to cancel an order.
          </li>
          <li>
            <strong>Confirm deposit terms before accepting:</strong> Whenever a
            customer pays a deposit on a large or far-advance order, tell them
            clearly whether it holds the date as non-refundable or refundable
            before groceries are bought so there are no misunderstandings.
          </li>
          <li>
            <strong>Builds trust:</strong> Clear pricing examples, payment
            methods, rescheduling notes, and allergy reminders make your family
            business feel organized and reliable.
          </li>
          <li>
            <strong>When someone calls to cancel:</strong> Open the order in{" "}
            <strong>Orders</strong>, check the payment/deposit and whether
            groceries were bought, then click <strong>Cancel</strong> (or{" "}
            <strong>Admin Cancel</strong>) once you agree on next steps.
          </li>
        </ul>
      </div>

      <p className="text-xs text-slate-500 border-t border-slate-100 pt-3">
        <strong>Want to change the limits or contact info?</strong> Open{" "}
        <strong>Settings → Cancellation Policy</strong> in the admin bar to
        update <strong>${policy.maxSelfCancelTotal.toFixed(0)}</strong> and{" "}
        <strong>{policy.minHoursBeforeEventForSelfCancel} hours</strong> right
        from the website (or use <strong>Settings → Scheduled Overrides</strong>{" "}
        for specific pick-up/delivery dates, weeks, months, or yearly seasons).
        Open the <strong>Contact</strong> tab to edit your public phone, email,
        pick-up area, and hours. Every page updates automatically.
      </p>
    </GuideSectionCard>
  );
}
