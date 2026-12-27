/**
 * @fileoverview Interactive checkout form allowing signed-in customers to pick
 * a saved contact/venue profile (or create a new one), choose fulfillment and
 * scheduling, and submit an order request.
 */
import { useMemo, useState, type FormEvent } from "react";
import { AlertTriangle, CalendarX2, MapPin, Plus, Store, Truck } from "lucide-react";
import type { User } from "firebase/auth";
import { formatDateTime, parseDateSafe } from "../../../lib/dateUtils";
import { formatPaymentMethodLabel } from "../../../lib/orderMeta";
import {
  getEffectiveOperations,
  getLocalTodayYmd,
} from "../../../lib/scheduleOverrides";
import {
  computeCheckoutCharges,
  useSiteSettings,
} from "../../../lib/siteSettings";
import type { CustomerProfile } from "../../../types/customer";
import type { MenuItem } from "../../../types/menu";
import type { FulfillmentType, OrderItem } from "../../../types/order";
import { placePublicOrder } from "./checkoutActions";

/** Props for {@link CheckoutForm}. */
interface CheckoutFormProps {
  /** Authenticated Firebase customer user placing the order. */
  user: User;
  /** Resolved Firestore customer document ID, if already loaded. */
  customerId: string | null;
  /** Customer's existing saved contact/venue profiles. */
  savedProfiles: CustomerProfile[];
  /** Profile used to prefill fields on initial mount. */
  initialProfile: CustomerProfile | null;
  /** Line items converted from the shopping cart. */
  cartOrderItems: OrderItem[];
  /** Live menu items used to check optional `leadTimeDays` notices. */
  menuItems?: MenuItem[];
  /** Order subtotal before any admin-applied discounts. */
  subtotal: number;
  /** Invoked with the created order's persistent `orderNumber` upon successful submission. */
  onOrderSubmitted: (orderNumber: string) => void;
}

/**
 * Collects contact info, fulfillment mode, preferred date/time, and optional
 * notes, then persists the order request via {@link placePublicOrder}.
 *
 * State is lazily initialized from `initialProfile`; the parent remounts this
 * component via a `key` whenever the user or default profile changes.
 */
export default function CheckoutForm({
  user,
  customerId,
  savedProfiles,
  initialProfile,
  cartOrderItems,
  menuItems = [],
  subtotal,
  onOrderSubmitted,
}: CheckoutFormProps) {
  const { blockedDates, operations, scheduleRules } = useSiteSettings();
  const [todayYmd] = useState(() => getLocalTodayYmd());
  const [selectedProfileId, setSelectedProfileId] = useState<string>(
    () => initialProfile?.id || "new",
  );
  const [profileLabel, setProfileLabel] = useState(
    () => initialProfile?.label || "",
  );
  const [contactName, setContactName] = useState(
    () => initialProfile?.name || user.displayName || "",
  );
  const [contactEmail, setContactEmail] = useState(
    () => initialProfile?.email || user.email || "",
  );
  const [contactPhone, setContactPhone] = useState(
    () => initialProfile?.phone || "",
  );
  const [contactAddress, setContactAddress] = useState(
    () => initialProfile?.address || "",
  );
  const [saveProfileForFuture, setSaveProfileForFuture] = useState(true);
  const [makeNewDefault, setMakeNewDefault] = useState(false);

  const [fulfillmentType, setFulfillmentType] =
    useState<FulfillmentType>("pickup");
  const [deliveryDateTime, setDeliveryDateTime] = useState("");
  const [notes, setNotes] = useState("");
  const [acceptedPolicy, setAcceptedPolicy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  // Capture local start-of-day once on mount so render/memo stays pure and timezone-safe.
  const [todayMidnightMs] = useState(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  });

  const selectedDateOnly = deliveryDateTime ? deliveryDateTime.slice(0, 10) : "";
  // Apply any scheduled override matching the chosen event date (falling back to today).
  const activeDateForRules = selectedDateOnly || todayYmd;
  const effectiveOps = useMemo(
    () =>
      getEffectiveOperations(operations, scheduleRules, activeDateForRules),
    [operations, scheduleRules, activeDateForRules],
  );
  const todayOps = useMemo(
    () => getEffectiveOperations(operations, scheduleRules, todayYmd),
    [operations, scheduleRules, todayYmd],
  );
  const matchedBlockedDate = useMemo(
    () => blockedDates.find((b) => b.date === selectedDateOnly) || null,
    [blockedDates, selectedDateOnly],
  );

  // Check if any item in the cart (or the global default lead time) needs more notice.
  const leadTimeWarnings = useMemo(() => {
    if (!deliveryDateTime) return [];
    const targetDate = parseDateSafe(deliveryDateTime);
    if (!targetDate) return [];
    const daysAhead =
      (targetDate.getTime() - todayMidnightMs) / (1000 * 60 * 60 * 24);
    const warnings: string[] = [];
    let maxItemLead = 0;
    for (const cartItem of cartOrderItems) {
      const menuItem = menuItems.find((m) => m.id === cartItem.menuItemId);
      const lead = menuItem?.leadTimeDays ?? 0;
      if (lead > maxItemLead) maxItemLead = lead;
      if (lead > 0 && daysAhead < lead) {
        warnings.push(
          `${cartItem.name} normally needs ${lead} ${lead === 1 ? "day" : "days"}' notice.`,
        );
      }
    }
    if (
      warnings.length === 0 &&
      effectiveOps.defaultLeadTimeDays > 0 &&
      daysAhead < effectiveOps.defaultLeadTimeDays
    ) {
      warnings.push(
        `Most orders normally need at least ${effectiveOps.defaultLeadTimeDays} ${effectiveOps.defaultLeadTimeDays === 1 ? "day" : "days"}' notice.`,
      );
    }
    return warnings;
  }, [
    deliveryDateTime,
    cartOrderItems,
    menuItems,
    todayMidnightMs,
    effectiveOps.defaultLeadTimeDays,
  ]);

  const taxableSubtotal = useMemo(
    () =>
      cartOrderItems.reduce(
        (sum, item) => sum + (item.isTaxable ? item.lineTotal : 0),
        0,
      ),
    [cartOrderItems],
  );

  const { deliveryFee, taxAmount, totalAmount } = useMemo(
    () =>
      computeCheckoutCharges(
        subtotal,
        fulfillmentType,
        effectiveOps,
        taxableSubtotal,
      ),
    [subtotal, fulfillmentType, effectiveOps, taxableSubtotal],
  );

  const isOrderingPaused = todayOps.pauseNewOrders || effectiveOps.pauseNewOrders;

  const deliveryMinNotMet =
    fulfillmentType === "delivery" &&
    effectiveOps.deliveryMinOrder > 0 &&
    subtotal < effectiveOps.deliveryMinOrder;

  const formattedPaymentMethods = operations.acceptedPaymentMethods
    .map((m) => formatPaymentMethodLabel(m))
    .join(", ");

  // Switching to "new" resets contact fields to the Auth user's defaults.
  const handleSelectProfile = (profileId: string) => {
    setSelectedProfileId(profileId);
    if (profileId === "new") {
      setProfileLabel("");
      setContactName(user.displayName || "");
      setContactEmail(user.email || "");
      setContactPhone("");
      setContactAddress("");
      setSaveProfileForFuture(true);
      setMakeNewDefault(false);
      return;
    }

    const found = savedProfiles.find((p) => p.id === profileId);
    if (found) {
      setProfileLabel(found.label);
      setContactName(found.name);
      setContactEmail(found.email || user.email || "");
      setContactPhone(found.phone || "");
      setContactAddress(found.address || "");
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (cartOrderItems.length === 0) return;

    if (!contactName.trim() || !contactPhone.trim()) {
      alert("Please enter a contact name and phone number for this order.");
      return;
    }
    if (fulfillmentType === "delivery" && !contactAddress.trim()) {
      alert("Please enter a delivery address.");
      return;
    }
    if (isOrderingPaused) {
      alert(
        "Online order requests are temporarily paused for this period. Please check back soon or call us directly.",
      );
      return;
    }
    if (deliveryMinNotMet) {
      alert(
        `Delivery requires a minimum subtotal of $${effectiveOps.deliveryMinOrder.toFixed(2)}. Please add $${(effectiveOps.deliveryMinOrder - subtotal).toFixed(2)} more or choose Pick-up.`,
      );
      return;
    }
    if (matchedBlockedDate) {
      alert(
        `Sorry, ${formatDateTime(matchedBlockedDate.date) || matchedBlockedDate.date} is unavailable${matchedBlockedDate.reason ? ` (${matchedBlockedDate.reason})` : ""}. Please choose a different date.`,
      );
      return;
    }
    if (!acceptedPolicy) {
      alert(
        "Please check the box to confirm you have read and agree to our Order & Cancellation Policies.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const { orderNumber } = await placePublicOrder({
        user,
        customerId,
        savedProfiles,
        selectedProfileId,
        saveProfileForFuture,
        makeNewDefault,
        profileLabel,
        contactName,
        contactEmail,
        contactPhone,
        contactAddress,
        fulfillmentType,
        deliveryDateTime,
        notes,
        items: cartOrderItems,
        subtotal,
        deliveryFee,
        taxAmount,
        paymentMethod: operations.acceptedPaymentMethods[0] || "zelle",
      });
      onOrderSubmitted(orderNumber);
    } catch (err) {
      console.error(err);
      alert("Could not place your order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Saved Contact / Venue Profile Selector */}
      <div className="space-y-2">
        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
          Order For (Saved Name, Venue, or Business)
        </label>
        <div className="flex flex-wrap gap-2">
          {savedProfiles.map((prof) => (
            <button
              key={prof.id}
              type="button"
              onClick={() => handleSelectProfile(prof.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium border cursor-pointer transition-colors ${
                selectedProfileId === prof.id
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
              }`}
            >
              {prof.label}
              {prof.isDefault ? " (Default)" : ""}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleSelectProfile("new")}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium border cursor-pointer transition-colors ${
              selectedProfileId === "new"
                ? "bg-blue-600 text-white border-blue-600"
                : "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            New Venue / Business / Event
          </button>
        </div>
      </div>

      {/* Contact Details */}
      <div className="grid gap-3 sm:grid-cols-2">
        {selectedProfileId === "new" && (
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Label / Description *
            </label>
            <input
              type="text"
              required
              value={profileLabel}
              onChange={(e) => setProfileLabel(e.target.value)}
              placeholder="e.g., Downtown Office, Event Venue, Home"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Name for Order / Invoice *
          </label>
          <input
            type="text"
            required
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            placeholder="Full name or business name"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Phone Number *
          </label>
          <input
            type="tel"
            required
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            placeholder="Contact phone number"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Email Address
          </label>
          <input
            type="email"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            placeholder="Email for this order"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Fulfillment & Preferred Date/Time */}
      <div className="space-y-3 pt-2 border-t border-slate-100">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFulfillmentType("pickup")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium border cursor-pointer ${
              fulfillmentType === "pickup"
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-700 border-slate-300"
            }`}
          >
            <Store className="w-4 h-4" />
            Pick-up
          </button>
          <button
            type="button"
            onClick={() => setFulfillmentType("delivery")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium border cursor-pointer ${
              fulfillmentType === "delivery"
                ? "bg-blue-600 text-white border-blue-600"
                : "bg-white text-slate-700 border-slate-300"
            }`}
          >
            <Truck className="w-4 h-4" />
            Delivery
          </button>
        </div>

        {fulfillmentType === "delivery" && (
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Delivery / Venue Address *
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                required
                value={contactAddress}
                onChange={(e) => setContactAddress(e.target.value)}
                placeholder="Street address, suite/hall, city, state, zip"
                className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Preferred {fulfillmentType === "delivery" ? "Delivery" : "Pick-up"}{" "}
            Date & Time *
          </label>
          <input
            type="datetime-local"
            required
            value={deliveryDateTime}
            onChange={(e) => setDeliveryDateTime(e.target.value)}
            className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
              matchedBlockedDate
                ? "border-red-400 bg-red-50/40 focus:ring-red-400"
                : "border-slate-300 focus:ring-amber-500"
            }`}
          />
          {matchedBlockedDate && (
            <p className="mt-1.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 flex items-start gap-2">
              <CalendarX2 className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>
                <strong>Date Unavailable:</strong>{" "}
                {formatDateTime(matchedBlockedDate.date) ||
                  matchedBlockedDate.date}
                {matchedBlockedDate.reason
                  ? ` — ${matchedBlockedDate.reason}.`
                  : " is fully booked."}{" "}
                Please pick another date.
              </span>
            </p>
          )}
          {leadTimeWarnings.length > 0 && !matchedBlockedDate && (
            <div className="mt-1.5 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-semibold">Short Notice Heads-Up:</p>
                {leadTimeWarnings.map((w, idx) => (
                  <p key={idx}>{w}</p>
                ))}
                <p className="text-[11px] text-amber-800">
                  You can still submit your request and we will confirm if we
                  can accommodate it.
                </p>
              </div>
            </div>
          )}
          {blockedDates.length > 0 && (
            <p className="mt-1 text-[11px] text-slate-500">
              Unavailable dates:{" "}
              {blockedDates
                .slice(0, 6)
                .map((b) => formatDateTime(b.date) || b.date)
                .join(", ")}
              {blockedDates.length > 6 ? "..." : ""}
            </p>
          )}
        </div>
      </div>

      {/* Save new profile options */}
      {selectedProfileId === "new" && (
        <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-2 text-xs text-slate-700">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={saveProfileForFuture}
              onChange={(e) => setSaveProfileForFuture(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>
              Save this name, email, phone & address for future orders
            </span>
          </label>
          {saveProfileForFuture && (
            <label className="flex items-center gap-2 cursor-pointer pl-5 text-slate-600">
              <input
                type="checkbox"
                checked={makeNewDefault}
                onChange={(e) => setMakeNewDefault(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Set as my default contact profile</span>
            </label>
          )}
        </div>
      )}

      {/* Special Notes */}
      <div>
        <label className="block text-xs font-medium text-slate-600 mb-1">
          Special Notes (Optional)
        </label>
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Allergies, gate code, utensils"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>

      {/* Fees, Tax & Payment Info Summary */}
      {(deliveryFee > 0 ||
        taxAmount > 0 ||
        deliveryMinNotMet ||
        effectiveOps.paymentInstructions) && (
        <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 space-y-1.5 text-xs text-slate-700">
          {deliveryMinNotMet && (
            <p className="text-red-700 font-medium">
              Delivery requires a minimum order of $
              {effectiveOps.deliveryMinOrder.toFixed(2)} (add $
              {(effectiveOps.deliveryMinOrder - subtotal).toFixed(2)} more or
              choose Pick-up).
            </p>
          )}
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span className="font-medium">${subtotal.toFixed(2)}</span>
          </div>
          {fulfillmentType === "delivery" && effectiveOps.deliveryFee > 0 && (
            <div className="flex justify-between">
              <span>
                Delivery Fee
                {deliveryFee === 0 && effectiveOps.freeDeliveryOver > 0
                  ? ` (Free over $${effectiveOps.freeDeliveryOver.toFixed(0)})`
                  : ""}
              </span>
              <span className="font-medium">
                {deliveryFee === 0 ? "Free" : `$${deliveryFee.toFixed(2)}`}
              </span>
            </div>
          )}
          {taxAmount > 0 && (
            <div className="flex justify-between">
              <span>
                Sales Tax ({effectiveOps.taxRatePercent}%
                {effectiveOps.taxAppliesTo === "taxable_items_only"
                  ? " on taxable items"
                  : ""}
                )
              </span>
              <span className="font-medium">${taxAmount.toFixed(2)}</span>
            </div>
          )}
          {(deliveryFee > 0 || taxAmount > 0) && (
            <div className="flex justify-between border-t border-slate-200 pt-1.5 font-semibold text-slate-900">
              <span>Estimated Total</span>
              <span>${totalAmount.toFixed(2)}</span>
            </div>
          )}
          <p className="text-[11px] text-slate-500 pt-1">
            <strong>Accepted:</strong> {formattedPaymentMethods}.{" "}
            {effectiveOps.paymentInstructions}
          </p>
        </div>
      )}

      {isOrderingPaused && (
        <div className="rounded-lg bg-amber-50 border border-amber-300 px-3.5 py-2.5 text-xs text-amber-950 font-medium">
          Online order requests are temporarily paused
          {selectedDateOnly && effectiveOps.pauseNewOrders
            ? ` for ${selectedDateOnly}`
            : ""}
          .{" "}
          {effectiveOps.announcementMessage ||
            todayOps.announcementMessage ||
            "Please call us directly."}
        </div>
      )}

      {/* Explicit policy acceptance checkbox (opens Policies in a new tab so form input is preserved) */}
      <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-700 cursor-pointer">
        <input
          type="checkbox"
          required
          checked={acceptedPolicy}
          onChange={(e) => setAcceptedPolicy(e.target.checked)}
          className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
        />
        <span>
          I have read and agree to the{" "}
          <a
            href="/policies"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-slate-900 underline underline-offset-2 hover:text-emerald-700"
          >
            Order &amp; Cancellation Policies
          </a>
          .
        </span>
      </label>

      <button
        type="submit"
        disabled={
          submitting ||
          Boolean(matchedBlockedDate) ||
          deliveryMinNotMet ||
          isOrderingPaused ||
          !acceptedPolicy
        }
        className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
      >
        {submitting
          ? "Submitting Order..."
          : `Place Order Request ($${totalAmount.toFixed(2)})`}
      </button>
    </form>
  );
}
