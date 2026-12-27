/**
 * @fileoverview Admin "Settings" page managing everyday storefront & kitchen
 * operations stored in Firestore at `siteSettings/operations`:
 * delivery fee/waiver/minimum, global lead time, max orders/day capacity,
 * accepted payment methods & instructions, announcement banner / pause new
 * orders toggle, optional tax rate, and custom receipt footer note.
 */
import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import {
  CalendarClock,
  CheckCircle2,
  CreditCard,
  ListPlus,
  Megaphone,
  RotateCcw,
  Save,
  Settings,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { db } from "../../../lib/firebase";
import { PAYMENT_METHOD_OPTIONS } from "../../../lib/orderMeta";
import {
  DEFAULT_OPERATIONS_SETTINGS,
  useSiteSettings,
} from "../../../lib/siteSettings";
import type {
  EnabledPaymentMethod,
  OperationsSettings,
  TaxAppliesTo,
} from "../../../types/settings";
import PolicySettings from "../PolicySettings";
import CustomOptionsSection from "./CustomOptionsSection";
import ScheduledOverridesSection from "./ScheduledOverridesSection";

const PAYMENT_METHOD_LABELS = PAYMENT_METHOD_OPTIONS;

function OperationsSettingsForm({
  initialOps,
}: {
  initialOps: OperationsSettings;
}) {
  const [deliveryFee, setDeliveryFee] = useState(
    String(initialOps.deliveryFee),
  );
  const [freeDeliveryOver, setFreeDeliveryOver] = useState(
    String(initialOps.freeDeliveryOver),
  );
  const [deliveryMinOrder, setDeliveryMinOrder] = useState(
    String(initialOps.deliveryMinOrder),
  );
  const [defaultLeadTimeDays, setDefaultLeadTimeDays] = useState(
    String(initialOps.defaultLeadTimeDays),
  );
  const [maxOrdersPerDay, setMaxOrdersPerDay] = useState(
    String(initialOps.maxOrdersPerDay),
  );
  const [acceptedMethods, setAcceptedMethods] = useState<
    EnabledPaymentMethod[]
  >(initialOps.acceptedPaymentMethods);
  const [paymentInstructions, setPaymentInstructions] = useState(
    initialOps.paymentInstructions,
  );
  const [announcementEnabled, setAnnouncementEnabled] = useState(
    initialOps.announcementEnabled,
  );
  const [announcementMessage, setAnnouncementMessage] = useState(
    initialOps.announcementMessage,
  );
  const [pauseNewOrders, setPauseNewOrders] = useState(
    initialOps.pauseNewOrders,
  );
  const [taxRatePercent, setTaxRatePercent] = useState(
    String(initialOps.taxRatePercent),
  );
  const [taxAppliesTo, setTaxAppliesTo] = useState<TaxAppliesTo>(
    initialOps.taxAppliesTo,
  );
  const [taxDeliveryFee, setTaxDeliveryFee] = useState(
    initialOps.taxDeliveryFee,
  );
  const [receiptFooterNote, setReceiptFooterNote] = useState(
    initialOps.receiptFooterNote,
  );
  const [enableCustomerDietaryPrefs, setEnableCustomerDietaryPrefs] = useState(
    initialOps.enableCustomerDietaryPrefs,
  );
  const [enableSpiceLevelSlider, setEnableSpiceLevelSlider] = useState(
    initialOps.enableSpiceLevelSlider,
  );

  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState("");
  const [error, setError] = useState("");

  const toggleMethod = (method: EnabledPaymentMethod) => {
    setSavedMessage("");
    setAcceptedMethods((prev) => {
      if (prev.includes(method)) {
        if (prev.length === 1) return prev; // Keep at least one method enabled.
        return prev.filter((m) => m !== method);
      }
      return [...prev, method];
    });
  };

  const handleResetDefaults = () => {
    const d = DEFAULT_OPERATIONS_SETTINGS;
    setDeliveryFee(String(d.deliveryFee));
    setFreeDeliveryOver(String(d.freeDeliveryOver));
    setDeliveryMinOrder(String(d.deliveryMinOrder));
    setDefaultLeadTimeDays(String(d.defaultLeadTimeDays));
    setMaxOrdersPerDay(String(d.maxOrdersPerDay));
    setAcceptedMethods(d.acceptedPaymentMethods);
    setPaymentInstructions(d.paymentInstructions);
    setAnnouncementEnabled(d.announcementEnabled);
    setAnnouncementMessage(d.announcementMessage);
    setPauseNewOrders(d.pauseNewOrders);
    setTaxRatePercent(String(d.taxRatePercent));
    setTaxAppliesTo(d.taxAppliesTo);
    setTaxDeliveryFee(d.taxDeliveryFee);
    setReceiptFooterNote(d.receiptFooterNote);
    setEnableCustomerDietaryPrefs(d.enableCustomerDietaryPrefs);
    setEnableSpiceLevelSlider(d.enableSpiceLevelSlider);
    setSavedMessage("");
    setError("");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSavedMessage("");
    setError("");

    const parsedFee = Math.max(0, parseFloat(deliveryFee) || 0);
    const parsedFreeOver = Math.max(0, parseFloat(freeDeliveryOver) || 0);
    const parsedMinOrder = Math.max(0, parseFloat(deliveryMinOrder) || 0);
    const parsedLead = Math.max(0, parseInt(defaultLeadTimeDays, 10) || 0);
    const parsedMaxPerDay = Math.max(0, parseInt(maxOrdersPerDay, 10) || 0);
    const parsedTax = Math.max(0, parseFloat(taxRatePercent) || 0);

    if (parsedTax > 30) {
      setError("Tax rate looks unusually high (over 30%). Please double-check.");
      return;
    }

    setSaving(true);
    try {
      await setDoc(
        doc(db, "siteSettings", "operations"),
        {
          deliveryFee: parsedFee,
          freeDeliveryOver: parsedFreeOver,
          deliveryMinOrder: parsedMinOrder,
          defaultLeadTimeDays: parsedLead,
          maxOrdersPerDay: parsedMaxPerDay,
          acceptedPaymentMethods: acceptedMethods,
          paymentInstructions: paymentInstructions.trim(),
          announcementEnabled,
          announcementMessage: announcementMessage.trim(),
          pauseNewOrders,
          taxRatePercent: parsedTax,
          taxAppliesTo,
          taxDeliveryFee,
          receiptFooterNote: receiptFooterNote.trim(),
          enableCustomerDietaryPrefs,
          enableSpiceLevelSlider,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
      setSavedMessage(
        "Store settings saved! Storefront banner, checkout fees/tax, payment info, and receipts updated immediately.",
      );
    } catch (err) {
      console.error("Failed to save operations settings:", err);
      setError("Could not save store settings. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Delivery & Capacity */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Truck className="w-5 h-5 text-blue-600" />
          <h3 className="text-base font-semibold text-slate-900">
            Delivery Fees, Minimums &amp; Daily Capacity
          </h3>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Flat Delivery Fee ($)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={deliveryFee}
              onChange={(e) => {
                setSavedMessage("");
                setDeliveryFee(e.target.value);
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Default: <strong>$0</strong> (free). Example: $15.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Free Delivery Over ($)
            </label>
            <input
              type="number"
              min="0"
              step="1"
              value={freeDeliveryOver}
              onChange={(e) => {
                setSavedMessage("");
                setFreeDeliveryOver(e.target.value);
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Default: <strong>$150</strong> (0 = never waived).
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Delivery Minimum Order ($)
            </label>
            <input
              type="number"
              min="0"
              step="1"
              value={deliveryMinOrder}
              onChange={(e) => {
                setSavedMessage("");
                setDeliveryMinOrder(e.target.value);
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Default: <strong>$0</strong> (no minimum). Example: $75.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Default Lead Time (Days)
            </label>
            <input
              type="number"
              min="0"
              step="1"
              value={defaultLeadTimeDays}
              onChange={(e) => {
                setSavedMessage("");
                setDefaultLeadTimeDays(e.target.value);
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Default: <strong>2 days</strong> advance notice (0 = off). Shows a
              soft heads-up on Checkout; item lead times override this.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Max Orders Per Day (Capacity)
            </label>
            <input
              type="number"
              min="0"
              step="1"
              value={maxOrdersPerDay}
              onChange={(e) => {
                setSavedMessage("");
                setMaxOrdersPerDay(e.target.value);
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Default: <strong>0</strong> (unlimited — ideal when you take
              many small/short orders). Set a number to see a warning on{" "}
              <strong>Prep &amp; Dates</strong> when a day hits that count.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Optional Sales Tax (%)
            </label>
            <input
              type="number"
              min="0"
              max="30"
              step="0.01"
              value={taxRatePercent}
              onChange={(e) => {
                setSavedMessage("");
                setTaxRatePercent(e.target.value);
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Default: <strong>0%</strong> (hidden until &gt; 0).
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
          <p className="text-xs font-semibold text-slate-800">
            Sales Tax Rules (When Tax % &gt; 0)
          </p>
          <p className="text-[11px] text-slate-500">
            Not all food items are taxed in every state. Use the default option
            below so regular food stays tax-exempt and tax applies only to items
            you mark as <strong>Taxable</strong> (such as beverages, chafing
            dishes, or equipment rentals) on the Menu page.
          </p>
          <div className="flex flex-wrap gap-4 text-xs text-slate-800 pt-0.5">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="taxAppliesTo"
                value="taxable_items_only"
                checked={taxAppliesTo === "taxable_items_only"}
                onChange={() => {
                  setSavedMessage("");
                  setTaxAppliesTo("taxable_items_only");
                }}
              />
              <span>
                <strong>Taxable items only</strong> (default — food stays exempt
                unless checked)
              </span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="taxAppliesTo"
                value="all_items"
                checked={taxAppliesTo === "all_items"}
                onChange={() => {
                  setSavedMessage("");
                  setTaxAppliesTo("all_items");
                }}
              />
              <span>All menu items</span>
            </label>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={taxDeliveryFee}
              onChange={(e) => {
                setSavedMessage("");
                setTaxDeliveryFee(e.target.checked);
              }}
              className="rounded border-slate-300"
            />
            Also apply sales tax to the delivery fee (off by default)
          </label>
        </div>
      </section>

      {/* Payments & Receipts */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-emerald-600" />
          <h3 className="text-base font-semibold text-slate-900">
            Accepted Payment Methods &amp; Receipt Note
          </h3>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-700">
            Accepted Payment Methods (shown on Checkout &amp; Policies)
          </p>
          <div className="flex flex-wrap gap-2">
            {PAYMENT_METHOD_LABELS.map((m) => {
              const checked = acceptedMethods.includes(m.value);
              return (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => toggleMethod(m.value)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium border cursor-pointer transition-colors ${
                    checked
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Payment Instructions (Shown on Checkout &amp; Receipts)
          </label>
          <textarea
            rows={2}
            value={paymentInstructions}
            onChange={(e) => {
              setSavedMessage("");
              setPaymentInstructions(e.target.value);
            }}
            placeholder="e.g., Zelle handle shared once we confirm your order."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Custom Receipt Footer / Thank-You Note
          </label>
          <input
            type="text"
            value={receiptFooterNote}
            onChange={(e) => {
              setSavedMessage("");
              setReceiptFooterNote(e.target.value);
            }}
            placeholder="e.g., Thank you for supporting our family kitchen! Reheat trays at 325°F for 15 min."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </section>

      {/* Vacation / Announcement Banner */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-amber-600" />
          <h3 className="text-base font-semibold text-slate-900">
            Announcement Banner &amp; Vacation Pause
          </h3>
        </div>

        <div className="flex flex-wrap gap-6 text-xs text-slate-800">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={announcementEnabled}
              onChange={(e) => {
                setSavedMessage("");
                setAnnouncementEnabled(e.target.checked);
              }}
              className="rounded border-slate-300"
            />
            Show announcement banner at top of public website
          </label>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={pauseNewOrders}
              onChange={(e) => {
                setSavedMessage("");
                setPauseNewOrders(e.target.checked);
              }}
              className="rounded border-slate-300"
            />
            <strong>Pause new online orders</strong> (customers can still browse
            menu)
          </label>
        </div>

        <div className="border-t border-slate-100 pt-3 space-y-2">
          <p className="text-xs font-semibold text-slate-800">
            Optional Customer Features (Turn Off Anytime If Not Needed)
          </p>
          <div className="flex flex-wrap gap-6 text-xs text-slate-800">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={enableCustomerDietaryPrefs}
                onChange={(e) => {
                  setSavedMessage("");
                  setEnableCustomerDietaryPrefs(e.target.checked);
                }}
                className="rounded border-slate-300"
              />
              Enable saved <strong>Dietary Preferences</strong> (Vegan,
              Gluten-Free, etc. auto-filter)
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={enableSpiceLevelSlider}
                onChange={(e) => {
                  setSavedMessage("");
                  setEnableSpiceLevelSlider(e.target.checked);
                }}
                className="rounded border-slate-300"
              />
              Enable drag-to-select <strong>Spice / Hotness Slider</strong> on
              Checkout &amp; Profile
            </label>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Banner Message
          </label>
          <input
            type="text"
            value={announcementMessage}
            onChange={(e) => {
              setSavedMessage("");
              setAnnouncementMessage(e.target.value);
            }}
            placeholder="e.g., Closed Dec 28 – Jan 2 for family vacation. Taking orders for Jan 3+!"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
      </section>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-xs text-red-700">
          {error}
        </div>
      )}

      {savedMessage && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs text-emerald-800 inline-flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{savedMessage}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {saving ? "Saving..." : "Save Store Settings"}
        </button>

        <button
          type="button"
          onClick={handleResetDefaults}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Reset to Defaults
        </button>
      </div>
    </form>
  );
}

/** Unified admin settings page for store defaults, cancellation policy, and scheduled overrides. */
export default function OperationsSettingsPage() {
  const { operations, scheduleRules, loading } = useSiteSettings();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get("tab");
  const activeTab: "defaults" | "policy" | "schedules" | "options" =
    rawTab === "policy"
      ? "policy"
      : rawTab === "schedules"
        ? "schedules"
        : rawTab === "options"
          ? "options"
          : "defaults";
  const enabledCount = scheduleRules.filter((r) => r.enabled).length;

  const formKey = [
    loading ? "loading" : "ready",
    operations.deliveryFee,
    operations.freeDeliveryOver,
    operations.deliveryMinOrder,
    operations.defaultLeadTimeDays,
    operations.maxOrdersPerDay,
    operations.acceptedPaymentMethods.join(","),
    operations.paymentInstructions,
    operations.announcementEnabled,
    operations.announcementMessage,
    operations.pauseNewOrders,
    operations.taxRatePercent,
    operations.taxAppliesTo,
    operations.taxDeliveryFee,
    operations.receiptFooterNote,
    operations.enableCustomerDietaryPrefs,
    operations.enableSpiceLevelSlider,
  ].join("|");

  return (
    <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-start gap-3">
        <div className="p-3 rounded-xl bg-slate-200 text-slate-800 shrink-0">
          <Settings className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">
            Settings &amp; Cancellation Policy
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Manage everyday store defaults, cancellation rules, and temporary or
            recurring overrides for specific pick-up/delivery dates, weeks,
            months, or yearly seasons.
          </p>
        </div>
      </div>

      {/* Sub-navigation: Store & Orders | Cancellation Policy | Scheduled Overrides */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setSearchParams({})}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer transition-colors ${
            activeTab === "defaults"
              ? "bg-slate-900 text-white"
              : "bg-white text-slate-700 border border-slate-300 hover:bg-slate-50"
          }`}
        >
          <Settings className="w-3.5 h-3.5" />
          Store &amp; Orders
        </button>
        <button
          type="button"
          onClick={() => setSearchParams({ tab: "policy" })}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer transition-colors ${
            activeTab === "policy"
              ? "bg-amber-700 text-white"
              : "bg-white text-slate-700 border border-slate-300 hover:bg-slate-50"
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          Cancellation Policy
        </button>
        <button
          type="button"
          onClick={() => setSearchParams({ tab: "schedules" })}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer transition-colors ${
            activeTab === "schedules"
              ? "bg-indigo-600 text-white"
              : "bg-white text-slate-700 border border-slate-300 hover:bg-slate-50"
          }`}
        >
          <CalendarClock className="w-3.5 h-3.5" />
          Scheduled Overrides
          {enabledCount > 0 && (
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none ${
                activeTab === "schedules"
                  ? "bg-white/20 text-white"
                  : "bg-indigo-100 text-indigo-800"
              }`}
            >
              {enabledCount}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setSearchParams({ tab: "options" })}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer transition-colors ${
            activeTab === "options"
              ? "bg-teal-700 text-white"
              : "bg-white text-slate-700 border border-slate-300 hover:bg-slate-50"
          }`}
        >
          <ListPlus className="w-3.5 h-3.5" />
          Custom Options
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Loading store settings...</p>
      ) : activeTab === "policy" ? (
        <PolicySettings embedded />
      ) : activeTab === "schedules" ? (
        <ScheduledOverridesSection />
      ) : activeTab === "options" ? (
        <CustomOptionsSection />
      ) : (
        <OperationsSettingsForm key={formKey} initialOps={operations} />
      )}
    </main>
  );
}
