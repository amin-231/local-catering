/**
 * @fileoverview Dedicated Owner's Guide section walking through the unified
 * Settings page, its 4 sub-tabs (Store & Orders, Cancellation Policy,
 * Scheduled Overrides, Custom Options), and every customizable option.
 */
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarClock,
  ListPlus,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import GuideSectionCard from "./GuideSectionCard";

/** Plain-English walkthrough of `/admin/settings` and all customizable options. */
export default function SettingsGuide() {
  return (
    <GuideSectionCard
      id="guide-settings"
      icon={<Settings className="w-5 h-5" />}
      iconBgClass="bg-slate-200 text-slate-800"
      title="Settings, Custom Options & Scheduled Overrides"
      subtitle="One place to control your store rules, cancellation policy, holiday/weekend schedules, and custom dropdown options."
    >
      {/* Navigation overview */}
      <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2.5">
        <p className="text-xs font-semibold text-slate-900">
          How to Get Around the Settings Page
        </p>
        <p className="text-xs text-slate-600 leading-relaxed">
          Click <strong>Settings</strong> in the top admin bar (or the{" "}
          <strong>Settings &amp; Policy</strong> card on the Home dashboard). At
          the top of that page you&apos;ll see{" "}
          <strong>4 sub-tabs</strong> — click any shortcut below to jump
          straight there:
        </p>
        <div className="flex flex-wrap gap-2 pt-0.5">
          <Link
            to="/admin/settings"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Settings className="w-3.5 h-3.5" />
            Store &amp; Orders
            <ArrowRight className="w-3 h-3" />
          </Link>
          <Link
            to="/admin/settings?tab=policy"
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Cancellation Policy
            <ArrowRight className="w-3 h-3" />
          </Link>
          <Link
            to="/admin/settings?tab=schedules"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <CalendarClock className="w-3.5 h-3.5" />
            Scheduled Overrides
            <ArrowRight className="w-3 h-3" />
          </Link>
          <Link
            to="/admin/settings?tab=options"
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
          >
            <ListPlus className="w-3.5 h-3.5" />
            Custom Options
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {/* Tab 1: Store & Orders */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
        <p className="text-xs font-semibold text-slate-900 inline-flex items-center gap-1.5">
          <SlidersHorizontal className="w-4 h-4 text-slate-700" />
          1. Store &amp; Orders (Your Regular Day-to-Day Defaults)
        </p>
        <ul className="list-disc list-inside space-y-1.5 text-xs text-slate-700">
          <li>
            <strong>Delivery Fee, Waiver &amp; Minimum:</strong> Defaults to{" "}
            <strong>$0</strong> delivery fee, <strong>$150</strong> free
            delivery over (<code>0</code> = never waived), and{" "}
            <strong>$0</strong> delivery minimum order.
          </li>
          <li>
            <strong>Default Lead Time (Days):</strong> Defaults to{" "}
            <strong>2 days</strong> advance notice (<code>0</code> = off). Shows
            a soft <em>Short Notice Heads-Up</em> on Checkout without blocking
            the customer. Per-item lead times on the Menu override this default.
          </li>
          <li>
            <strong>Max Orders Per Day:</strong> Defaults to{" "}
            <strong>0 (unlimited)</strong> so small/short orders never trigger
            false alerts. Set a number (e.g., 5 or 10 during holidays) to show
            busy-day warnings inside <strong>Prep &amp; Dates</strong>.
          </li>
          <li>
            <strong>Optional Sales Tax (Per-Item Support):</strong> Defaults to{" "}
            <strong>0%</strong> (hidden until &gt; 0). Defaults to{" "}
            <strong>Taxable items only</strong> so regular food stays exempt
            unless you check <em>Taxable Item</em> on beverages, chafing dishes,
            or rentals. You can switch to <em>All menu items</em>, toggle{" "}
            <em>Tax delivery fee</em>, or uncheck tax when creating an order for
            tax-exempt groups (like temples or nonprofits).
          </li>
          <li>
            <strong>Accepted Payment Methods (7 options):</strong> Toggle{" "}
            <strong>Zelle, Venmo, Cash, Check, Credit Card, Debit Card,</strong>{" "}
            and <strong>Other</strong> — plus customize the payment instruction
            note shown on Checkout, Policies, and Receipts.
          </li>
          <li>
            <strong>Custom Receipt Footer Note:</strong> Printed at the bottom
            of every receipt (thank-you note, reheating tips, etc.).
          </li>
          <li>
            <strong>Announcement Banner &amp; Pause New Orders:</strong> Show a
            top notice banner across your public site (vacations, holiday menus)
            and optionally pause online order requests while letting visitors
            keep browsing the menu.
          </li>
          <li>
            <strong>Customer Feature Toggles (On/Off Anytime):</strong> Turn{" "}
            <strong>Saved Dietary Preferences</strong> (auto-filter on Menu
            &amp; My Profile) or the <strong>Spice / Hotness Slider</strong>{" "}
            (drag-to-select Mild → Extra Hot on Checkout &amp; Profile) on or
            off anytime if not needed or misused.
          </li>
        </ul>
      </div>

      {/* Tab 2: Cancellation Policy */}
      <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-2">
        <p className="text-xs font-semibold text-amber-950 inline-flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-amber-700" />
          2. Cancellation Policy (Mode &amp; Limits)
        </p>
        <ul className="list-disc list-inside space-y-1 text-xs text-amber-950/90">
          <li>
            <strong>Cancel Scenario:</strong> Default is{" "}
            <strong>Cancel Before Accepting Only</strong> (once accepted,
            customers must call). Switch anytime to{" "}
            <strong>Hybrid Approval</strong> (cancel requests for you to Approve
            or Decline) or <strong>Always Call to Cancel</strong>.
          </li>
          <li>
            <strong>Limits:</strong> Adjustable{" "}
            <strong>Max Order Total</strong> (default <strong>$500</strong>)
            and <strong>Min Notice Before Event</strong> (default{" "}
            <strong>48 hours</strong>).
          </li>
        </ul>
      </div>

      {/* Tab 3: Scheduled Overrides */}
      <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-2">
        <p className="text-xs font-semibold text-indigo-950 inline-flex items-center gap-1.5">
          <CalendarClock className="w-4 h-4 text-indigo-700" />
          3. Scheduled Overrides (Temporary &amp; Recurring Rules)
        </p>
        <p className="text-xs text-indigo-900">
          Keep your regular day-to-day defaults untouched while pre-scheduling
          special rules for <strong>Specific Date(s)</strong>,{" "}
          <strong>Every Week</strong> (e.g., Fri–Sun),{" "}
          <strong>Every Month</strong>, or <strong>Every Year</strong> (e.g.,
          <code>12-20</code> to <code>01-05</code>). Only the fields you fill
          in change!
        </p>
        <p className="text-[11px] text-indigo-800">
          <strong>Which date is checked?</strong> Fees, minimums, lead time, max
          orders/day, and cancellation rules match each order&apos;s{" "}
          <strong>Pick-up / Delivery Date</strong>. Banners and site-wide pauses
          also show on today&apos;s date.{" "}
          <strong>Priority:</strong> Specific Date(s) &gt; Yearly &gt; Monthly
          &gt; Weekly &gt; Regular Defaults.
        </p>
      </div>

      {/* Tab 4: Custom Options */}
      <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4 space-y-2.5">
        <p className="text-xs font-semibold text-teal-950 inline-flex items-center gap-1.5">
          <ListPlus className="w-4 h-4 text-teal-700" />
          4. Custom Options (12 Customizable Quick-Pick Lists)
        </p>
        <p className="text-xs text-teal-900">
          Every original built-in option stays safely locked as a default. Add
          your own business-specific choices below — they appear immediately
          across the website, and users can still pick <strong>Other</strong>{" "}
          anytime to type a one-off answer:
        </p>
        <div className="grid gap-2.5 sm:grid-cols-3 text-[11px] text-teal-950">
          <div className="rounded-lg bg-white/80 border border-teal-200 p-3 space-y-1">
            <p className="font-semibold">Menu Item Options</p>
            <ul className="list-disc list-inside space-y-0.5 text-teal-900">
              <li>Price Units (per tray, per pot…)</li>
              <li>Permanent Dietary Tags (always true)</li>
              <li>Optional / On-Request Tags (separate list)</li>
            </ul>
          </div>
          <div className="rounded-lg bg-white/80 border border-teal-200 p-3 space-y-1">
            <p className="font-semibold">Customer-Visible Messages</p>
            <ul className="list-disc list-inside space-y-0.5 text-teal-900">
              <li>Customer Cancel Reasons (pending)</li>
              <li>Customer Request Reasons (accepted)</li>
              <li>Admin Cancel Messages</li>
              <li>Admin Decline Request Messages</li>
              <li>Pause Cancel Notes</li>
              <li>Blackout / Unavailable Date Reasons</li>
            </ul>
          </div>
          <div className="rounded-lg bg-white/80 border border-teal-200 p-3 space-y-1">
            <p className="font-semibold">Admin-Only Internal Notes</p>
            <ul className="list-disc list-inside space-y-0.5 text-teal-900">
              <li>Private Cancelled Order Notes</li>
              <li>Internal Discount Notes</li>
              <li>Order Edit / Change Reasons</li>
            </ul>
          </div>
        </div>
      </div>

      <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-3">
        <strong>Tip:</strong> All 4 sub-tabs save directly to Firebase — changes
        go live immediately across your public storefront, checkout, receipts,
        and admin dashboard. To update your public phone number, email, pick-up
        area, or hours, use the separate <strong>Contact</strong> tab in the top
        bar.
      </p>
    </GuideSectionCard>
  );
}
