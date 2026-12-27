/**
 * @fileoverview Customer-facing Order, Cancellation & Refund Policies page.
 * Uses clear, unambiguous language (including a quick-reference refund matrix)
 * and pulls live cancellation limits from `CANCEL_POLICY` so copy never drifts
 * from application logic or Firestore security rules.
 */
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Info,
  Lock,
  Mail,
  MessageSquare,
  Phone,
  PhoneCall,
  RefreshCw,
  ShieldCheck,
  Tag,
} from "lucide-react";
import {
  ALL_PAYMENT_METHODS,
  formatPaymentMethodLabel,
} from "../../../lib/orderMeta";
import {
  describePolicyOverridesOnly,
  describeRuleSchedule,
  hasPolicyOverride,
} from "../../../lib/scheduleOverrides";
import { toTelHref, useSiteSettings } from "../../../lib/siteSettings";

interface PublicPoliciesProps {
  /** Navigates to another public storefront page. */
  onNavigate: (page: "home" | "menu" | "about" | "policies") => void;
}

/** Displays clear, unambiguous catering policies for Local Catering customers. */
export default function PublicPolicies({ onNavigate }: PublicPoliciesProps) {
  const { businessInfo, policy, operations, scheduleRules } = useSiteSettings();
  const scheduledPolicyRules = scheduleRules.filter(
    (r) => r.enabled && hasPolicyOverride(r),
  );
  const maxTotal = policy.maxSelfCancelTotal.toFixed(0);
  const minHours = policy.minHoursBeforeEventForSelfCancel;
  const paymentLabels = (
    operations.acceptedPaymentMethods.length > 0
      ? operations.acceptedPaymentMethods
      : ALL_PAYMENT_METHODS
  ).map((m) => formatPaymentMethodLabel(m));

  return (
    <main className="max-w-4xl mx-auto px-4 py-10 space-y-6">
      {/* Header */}
      <section className="bg-gradient-to-br from-emerald-50/70 via-white to-amber-50/40 rounded-3xl border border-slate-200 p-7 sm:p-9 shadow-sm space-y-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="h-12 w-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <span className="inline-flex items-center rounded-full bg-emerald-100/80 text-emerald-800 px-2.5 py-0.5 text-[11px] font-medium">
              Customer Policies
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Order, Cancellation &amp; Refund Policies
            </h1>
            <p className="text-sm text-slate-600">
              Clear, upfront terms so there are no surprises for you or our
              kitchen
            </p>
          </div>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed border-t border-slate-200/70 pt-4">
          Every Local Catering order is cooked fresh to order in small batches.
          Please read the rules below before submitting an order request. Notice
          that <strong>cancelling online</strong> and{" "}
          <strong>receiving a deposit refund</strong> are separate things — both
          are spelled out clearly below.
        </p>
      </section>

      {/* Cancellation & Refund Policy */}
      <section className="bg-white rounded-2xl border border-slate-200 p-7 shadow-sm space-y-5">
        <div className="flex items-center gap-2.5">
          <CalendarClock className="w-5 h-5 text-amber-600 shrink-0" />
          <h2 className="text-lg font-semibold text-slate-900">
            Cancellation &amp; Refund Policy
          </h2>
        </div>

        {/* Key clarification */}
        <div className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-3 text-xs text-blue-900 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Important:</strong> &ldquo;Call to Cancel&rdquo; does{" "}
            <strong>not</strong> automatically mean your request will be
            refused — it means we need to speak directly to review your event
            date, ingredient purchases, and any agreed deposit before confirming
            a cancellation or refund.{" "}
            <em>
              Leaving a voicemail or message does not cancel an order until we
              confirm it.
            </em>
          </p>
        </div>

        {(businessInfo.phone || businessInfo.email) && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl bg-teal-50 border border-teal-200 px-4 py-2.5 text-xs text-teal-900">
            <span className="font-semibold">Need to call or email us?</span>
            {businessInfo.phone && (
              <a
                href={toTelHref(businessInfo.phone)}
                className="inline-flex items-center gap-1.5 font-semibold text-teal-800 hover:underline"
              >
                <Phone className="w-3.5 h-3.5" />
                {businessInfo.phone}
              </a>
            )}
            {businessInfo.email && (
              <a
                href={`mailto:${businessInfo.email}`}
                className="inline-flex items-center gap-1.5 font-semibold text-teal-800 hover:underline"
              >
                <Mail className="w-3.5 h-3.5" />
                {businessInfo.email}
              </a>
            )}
          </div>
        )}

        {/* Online Cancel vs Call to Cancel */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2">
            <p className="text-sm font-semibold text-emerald-900 inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              Eligible Online Actions
            </p>
            {policy.cancelMode === "call_only" ? (
              <p className="text-xs text-emerald-900">
                Online cancellation is currently turned off. Please call us
                directly to cancel or make changes to any order.
              </p>
            ) : (
              <>
                <p className="text-xs text-emerald-800">
                  When an order is under <strong>${maxTotal}</strong>, at least{" "}
                  <strong>{minHours} hours away</strong>, before groceries are
                  purchased, and not paused by us:
                </p>
                <ul className="list-disc list-inside space-y-1 text-xs text-emerald-900">
                  <li>
                    <strong>Pending Confirmation (not accepted yet):</strong>{" "}
                    <em>Cancel Order</em> cancels immediately.
                  </li>
                  {policy.cancelMode === "hybrid" ? (
                    <li>
                      <strong>Accepted (confirmed booking):</strong>{" "}
                      <em>Request Cancellation</em> sends us a request for
                      approval.{" "}
                      <strong>
                        Your order stays active until we approve it.
                      </strong>
                    </li>
                  ) : (
                    <li>
                      <strong>Accepted (confirmed booking):</strong> No online
                      cancellation after acceptance — please call us directly.
                    </li>
                  )}
                </ul>
              </>
            )}
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-2">
            <p className="text-sm font-semibold text-amber-900 inline-flex items-center gap-1.5">
              <PhoneCall className="w-4 h-4 text-amber-700 shrink-0" />
              Must Call Us to Cancel
            </p>
            <p className="text-xs text-amber-800">
              The online Cancel button is removed and you must call us if{" "}
              <strong>ANY</strong> of these apply:
            </p>
            <ul className="list-disc list-inside space-y-1 text-xs text-amber-900">
              <li>
                Order total is <strong>${maxTotal} or more</strong>.
              </li>
              <li>
                Event is <strong>within {minHours} hours</strong> of pick-up or
                delivery.
              </li>
              <li>
                <strong>Groceries/materials are purchased</strong> or cooking
                has started.
              </li>
              <li>
                Online cancellation was <strong>paused by us</strong> (your{" "}
                <em>My Orders</em> page will show the reason).
              </li>
            </ul>
          </div>
        </div>

        {/* Clear Scenario-by-Scenario Refund Table */}
        <div className="space-y-2 pt-1">
          <h3 className="text-sm font-semibold text-slate-900">
            At-a-Glance Cancellation &amp; Refund Guide
          </h3>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 text-slate-600 uppercase tracking-wide text-[11px]">
                <tr className="border-b border-slate-200">
                  <th className="px-3.5 py-2.5 font-semibold">
                    Order Stage / Situation
                  </th>
                  <th className="px-3.5 py-2.5 font-semibold">
                    Cancel Online?
                  </th>
                  <th className="px-3.5 py-2.5 font-semibold">
                    Deposit / Refund Outcome
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                <tr>
                  <td className="px-3.5 py-2.5 font-medium text-slate-900">
                    Pending Confirmation (not accepted yet)
                  </td>
                  <td className="px-3.5 py-2.5">
                    {policy.cancelMode === "call_only"
                      ? "No — call us"
                      : `Yes — instant cancel (if under $${maxTotal} and ${minHours}+ hrs out)`}
                  </td>
                  <td className="px-3.5 py-2.5 text-emerald-700 font-medium">
                    No charge (100% refund if any payment was sent early).
                  </td>
                </tr>
                <tr>
                  <td className="px-3.5 py-2.5 font-medium text-slate-900">
                    Accepted — before groceries purchased (eligible online)
                  </td>
                  <td className="px-3.5 py-2.5">
                    {policy.cancelMode === "hybrid"
                      ? "Request Cancellation (waits for our approval — not cancelled yet)"
                      : "No — call us"}
                  </td>
                  <td className="px-3.5 py-2.5 text-emerald-700 font-medium">
                    {policy.cancelMode === "hybrid"
                      ? "Full refund of any deposit paid once approved, unless a separate non-refundable date-hold deposit was agreed."
                      : "Reviewed by phone based on any date-hold agreement and notice given."}
                  </td>
                </tr>
                <tr>
                  <td className="px-3.5 py-2.5 font-medium text-slate-900">
                    Accepted — ${maxTotal}+, under {minHours} hrs, or cancel
                    paused
                  </td>
                  <td className="px-3.5 py-2.5">No — call us</td>
                  <td className="px-3.5 py-2.5 text-amber-800">
                    Reviewed by phone based on any date-hold agreement,
                    specialty items, and notice given. Any refund or credit is
                    confirmed in writing on your updated receipt.
                  </td>
                </tr>
                <tr>
                  <td className="px-3.5 py-2.5 font-medium text-slate-900">
                    Got Needed Groceries / In Process (prep started)
                  </td>
                  <td className="px-3.5 py-2.5">No — call us</td>
                  <td className="px-3.5 py-2.5 text-red-700 font-medium">
                    Deposit is kept (non-refundable) to cover purchased
                    ingredients, packaging, and prep labor. Partial refund or
                    credit is only possible if we have not incurred full cost.
                  </td>
                </tr>
                <tr>
                  <td className="px-3.5 py-2.5 font-medium text-slate-900">
                    No-show / unclaimed pick-up or unreachable at delivery
                  </td>
                  <td className="px-3.5 py-2.5">No</td>
                  <td className="px-3.5 py-2.5 text-red-700 font-medium">
                    Non-refundable, as fresh food prepared for your event cannot
                    be resold.
                  </td>
                </tr>
                <tr className="bg-emerald-50/40">
                  <td className="px-3.5 py-2.5 font-medium text-slate-900">
                    If Local Catering cancels your order (emergency / unavailable)
                  </td>
                  <td className="px-3.5 py-2.5">We contact you</td>
                  <td className="px-3.5 py-2.5 text-emerald-700 font-semibold">
                    100% full refund of all payments or deposits made — always.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-slate-500">
            <strong>Refund processing:</strong> Approved refunds are sent back
            via the original payment method typically within 3–5 business days
            once confirmed.
          </p>
        </div>

        {/* Special circumstances */}
        {scheduledPolicyRules.length > 0 && (
          <div className="rounded-xl bg-amber-50/60 border border-amber-200 p-4 space-y-2 text-xs text-amber-950">
            <p className="font-semibold">
              Holiday &amp; Peak-Date Cancellation Exceptions
            </p>
            <p className="text-amber-800">
              For pick-up or delivery dates matching the schedule below, these
              adjusted cancellation rules apply:
            </p>
            <ul className="list-disc list-inside space-y-1">
              {scheduledPolicyRules.map((rule) => (
                <li key={rule.id}>
                  <strong>{describeRuleSchedule(rule)}:</strong>{" "}
                  {describePolicyOverridesOnly(rule).join(" • ")}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5 text-xs text-slate-700">
          <p className="font-semibold text-slate-900 inline-flex items-center gap-1.5">
            <RefreshCw className="w-3.5 h-3.5 text-slate-600" />
            Rescheduling, Reducing Quantities &amp; Order Issues
          </p>
          <ul className="list-disc list-inside space-y-1">
            <li>
              <strong>Rescheduling:</strong> Subject to date availability.
              Before groceries are purchased, we will do our best to move your
              order (and apply any existing deposit) to a new date.
            </li>
            <li>
              <strong>Quantity changes:</strong> Adding dishes depends on
              kitchen availability. Reducing quantities after groceries are
              purchased may not reduce your order total if ingredients were
              already bought.
            </li>
            <li>
              <strong>Quality or missing-item concerns:</strong> Please contact
              us on the day of your event (with photos if possible) so we can
              resolve it promptly. Claims made well after an event may not be
              eligible for a refund.
            </li>
          </ul>
        </div>
      </section>

      {/* Other Ordering Policies */}
      <section className="bg-white rounded-2xl border border-slate-200 p-7 shadow-sm space-y-5">
        <div className="space-y-1.5">
          <h3 className="text-base font-semibold text-slate-900 inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />
            Order Requests &amp; Confirmation
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Submitting an order online creates a request marked{" "}
            <em>Pending Confirmation</em> — it is not yet a confirmed booking.
            Your event date and menu are reserved only after we review
            availability, confirm any deposit details with you, and mark the
            order <em>Accepted</em>.
          </p>
        </div>

        <div className="border-t border-slate-100 pt-5 space-y-1.5">
          <h3 className="text-base font-semibold text-slate-900 inline-flex items-center gap-2">
            <Tag className="w-4 h-4 text-amber-600 shrink-0" />
            Graduated Bulk Pricing &amp; Discounts
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            When a dish offers a bulk tier, the lower price applies{" "}
            <strong>only to the extra units inside that tier</strong> — never
            retroactively to earlier units.
          </p>
          <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5">
            <strong>Example:</strong> If an item is $8.00 each and drops to
            $7.00 starting at 11 units, ordering <strong>15 units</strong> costs
            (10 &times; $8.00) + (5 &times; $7.00) = <strong>$115.00</strong>{" "}
            (average $7.67 each — $5.00 saved automatically). Your cart and
            receipt always show the exact breakdown.
          </p>
        </div>

        <div className="border-t border-slate-100 pt-5 space-y-1.5">
          <h3 className="text-base font-semibold text-slate-900 inline-flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-emerald-600 shrink-0" />
            Deposits &amp; Payments
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            We accept <strong>{paymentLabels.join(", ")}</strong>. No payment is
            collected online during checkout — we confirm payment details
            directly with you.{" "}
            {operations.paymentInstructions.trim()
              ? `${operations.paymentInstructions.trim()} `
              : ""}
            For large or far-advance events, a deposit may be requested to hold
            your date and cover ingredients; we will always tell you whether it
            is refundable or non-refundable before you pay. Any remaining
            balance is due on or before pick-up or delivery.
          </p>
        </div>

        <div className="border-t border-slate-100 pt-5 space-y-1.5">
          <h3 className="text-base font-semibold text-slate-900 inline-flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-blue-600 shrink-0" />
            Pick-up, Delivery &amp; Time Changes
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Please double-check your delivery address, gate codes, and chosen
            time window before submitting. If you need to change pick-up vs.
            delivery or update your event time, call us as soon as possible — we
            do our best to accommodate changes based on our schedule.
            {operations.defaultLeadTimeDays > 0 && (
              <>
                {" "}
                Standard notice is{" "}
                <strong>
                  {operations.defaultLeadTimeDays}{" "}
                  {operations.defaultLeadTimeDays === 1 ? "day" : "days"}
                </strong>{" "}
                in advance (individual specialty dishes may require more).
              </>
            )}
            {(operations.deliveryFee > 0 || operations.deliveryMinOrder > 0) && (
              <>
                {" "}
                {operations.deliveryFee > 0 && (
                  <>
                    Delivery fee is{" "}
                    <strong>${operations.deliveryFee.toFixed(2)}</strong>
                    {operations.freeDeliveryOver > 0
                      ? ` (free on orders of $${operations.freeDeliveryOver.toFixed(2)}+)`
                      : ""}
                    .
                  </>
                )}{" "}
                {operations.deliveryMinOrder > 0 && (
                  <>
                    Minimum order for delivery is{" "}
                    <strong>${operations.deliveryMinOrder.toFixed(2)}</strong>.
                  </>
                )}
              </>
            )}
            {operations.taxRatePercent > 0 && (
              <>
                {" "}
                Sales tax of{" "}
                <strong>{operations.taxRatePercent.toFixed(2)}%</strong> applies{" "}
                {operations.taxAppliesTo === "taxable_items_only"
                  ? "only to taxable items (such as beverages or rentals)"
                  : "to menu items"}
                {operations.taxDeliveryFee ? " and delivery fees" : ""} at
                checkout.
              </>
            )}
          </p>
        </div>

        <div className="border-t border-slate-100 pt-5 space-y-1.5">
          <h3 className="text-base font-semibold text-slate-900 inline-flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            Allergies &amp; Dietary Preferences
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Please note any allergies, spice preferences, or special dietary
            requests (such as vegan, gluten-free, or nut-free) in the{" "}
            <strong>Order Notes</strong> box at checkout. Our kitchen handles
            common ingredients (dairy, wheat, nuts, spices), so please call us
            directly if someone has a severe allergy.
          </p>
        </div>

        <div className="border-t border-slate-100 pt-5 space-y-1.5">
          <h3 className="text-base font-semibold text-slate-900 inline-flex items-center gap-2">
            <Lock className="w-4 h-4 text-slate-600 shrink-0" />
            Your Account &amp; Privacy
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Your name, phone number, email, and saved venues/addresses are used
            only to prepare, confirm, and deliver your catering orders. You can
            update or remove saved profiles anytime under{" "}
            <strong>My Profile</strong>.
          </p>
        </div>

        {policy.homeKitchenNotice && (
          <div className="border-t border-slate-100 pt-5 space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900 inline-flex items-center gap-2">
              <Info className="w-4 h-4 text-amber-600 shrink-0" />
              Home-Kitchen Notice
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {policy.homeKitchenNotice}
            </p>
          </div>
        )}

        {policy.customPolicyNote && (
          <div className="border-t border-slate-100 pt-5 space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900 inline-flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              Additional Information
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {policy.customPolicyNote}
            </p>
          </div>
        )}
      </section>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="button"
          onClick={() => onNavigate("menu")}
          className="inline-flex items-center justify-center rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 transition-colors cursor-pointer"
        >
          Browse Menu
        </button>
        <button
          type="button"
          onClick={() => onNavigate("about")}
          className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          Back to About
        </button>
      </div>
    </main>
  );
}
