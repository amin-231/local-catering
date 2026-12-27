/**
 * @fileoverview Admin page for configuring the active online cancellation
 * scenario (`cancelMode`: Before Accepting Only [default], Hybrid Approval, or
 * Always Call to Cancel) plus editable dollar/day/hour thresholds stored in
 * Firestore at `siteSettings/policy`.
 */
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import {
  CalendarClock,
  CheckCircle2,
  PhoneCall,
  RotateCcw,
  Save,
  ShieldCheck,
  ShieldOff,
  SlidersHorizontal,
} from "lucide-react";
import { CANCEL_POLICY } from "../../../lib/cancelPolicy";
import { db } from "../../../lib/firebase";
import { useSiteSettings } from "../../../lib/siteSettings";
import type {
  CancelMode,
  CancelPolicySettings,
} from "../../../types/settings";

const CANCEL_MODE_OPTIONS: {
  value: CancelMode;
  title: string;
  badge?: string;
  description: string;
}[] = [
  {
    value: "before_accept_only",
    title: "Cancel Before Accepting Only",
    badge: "Default",
    description:
      "Customers can cancel online ONLY while Pending Confirmation. Once you accept an order, the cancel button disappears and they must call you.",
  },
  {
    value: "hybrid",
    title: "Hybrid Approval",
    description:
      "Instant cancel while Pending Confirmation. Once accepted, customers can submit a Cancel Request (with an optional reason) for you to Approve or Decline.",
  },
  {
    value: "call_only",
    title: "Always Call to Cancel",
    description:
      "Turns off all online cancellation and cancel requests (useful during holiday rushes, or busy wedding weekends).",
  },
];

/** Inner form keyed on loaded policy values so updates stay cleanly synced. */
function PolicySettingsForm({
  initialPolicy,
}: {
  initialPolicy: CancelPolicySettings;
}) {
  const [cancelMode, setCancelMode] = useState<CancelMode>(
    initialPolicy.cancelMode,
  );
  const [maxTotal, setMaxTotal] = useState(
    String(initialPolicy.maxSelfCancelTotal),
  );
  const [minHours, setMinHours] = useState(
    String(initialPolicy.minHoursBeforeEventForSelfCancel),
  );
  const [homeKitchenNotice, setHomeKitchenNotice] = useState(
    initialPolicy.homeKitchenNotice || "",
  );
  const [customPolicyNote, setCustomPolicyNote] = useState(
    initialPolicy.customPolicyNote || "",
  );
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState("");
  const [error, setError] = useState("");

  const previewTotal = Number(maxTotal) || CANCEL_POLICY.maxSelfCancelTotal;
  const previewHours =
    minHours.trim() === ""
      ? CANCEL_POLICY.minHoursBeforeEventForSelfCancel
      : Math.max(0, Number(minHours) || 0);

  const handleResetDefaults = () => {
    setCancelMode(CANCEL_POLICY.cancelMode);
    setMaxTotal(String(CANCEL_POLICY.maxSelfCancelTotal));
    setMinHours(String(CANCEL_POLICY.minHoursBeforeEventForSelfCancel));
    setHomeKitchenNotice("");
    setCustomPolicyNote("");
    setSavedMessage("");
    setError("");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSavedMessage("");
    setError("");

    const parsedTotal = parseFloat(maxTotal);
    const parsedHours = parseInt(minHours, 10);

    if (Number.isNaN(parsedTotal) || parsedTotal <= 0) {
      setError("Maximum online-cancel order total must be greater than $0.");
      return;
    }
    if (Number.isNaN(parsedHours) || parsedHours < 0) {
      setError("Minimum notice before event (hours) cannot be negative.");
      return;
    }

    setSaving(true);
    try {
      await setDoc(
        doc(db, "siteSettings", "policy"),
        {
          cancelMode,
          maxSelfCancelTotal: parsedTotal,
          minHoursBeforeEventForSelfCancel: parsedHours,
          homeKitchenNotice: homeKitchenNotice.trim(),
          customPolicyNote: customPolicyNote.trim(),
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
      setSavedMessage(
        "Policy settings saved! The website, Policies page, About page, My Orders, Firestore rules, and Owner's Guide now use these settings immediately.",
      );
    } catch (err) {
      console.error("Failed to save policy settings:", err);
      setError(
        "Could not save policy settings. Make sure the latest Firestore rules are deployed.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6"
      >
        {/* Scenario Mode Picker */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-amber-600" />
            <h3 className="text-sm font-semibold text-slate-900">
              Online Cancellation Scenario
            </h3>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {CANCEL_MODE_OPTIONS.map((opt) => {
              const selected = cancelMode === opt.value;
              const Icon =
                opt.value === "before_accept_only"
                  ? ShieldOff
                  : opt.value === "hybrid"
                    ? ShieldCheck
                    : PhoneCall;

              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setSavedMessage("");
                    setCancelMode(opt.value);
                  }}
                  className={`text-left rounded-xl border-2 p-4 space-y-1.5 transition-all cursor-pointer ${
                    selected
                      ? "border-amber-500 bg-amber-50/70 shadow-sm"
                      : "border-slate-200 bg-white hover:border-amber-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          selected ? "text-amber-700" : "text-slate-400"
                        }`}
                      />
                      {opt.title}
                    </span>
                    {opt.badge && (
                      <span className="rounded-full bg-slate-900 text-white px-2 py-0.5 text-[10px] font-semibold">
                        {opt.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    {opt.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Numeric Thresholds */}
        <div className="border-t border-slate-100 pt-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Online Cancellation Limits (Apply When Online Cancel Is On)
          </h3>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Max Order Total for Online Cancel ($)
              </label>
              <input
                type="number"
                min="1"
                step="1"
                required
                value={maxTotal}
                onChange={(e) => {
                  setSavedMessage("");
                  setMaxTotal(e.target.value);
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Default: <strong>${CANCEL_POLICY.maxSelfCancelTotal}</strong>.
                Orders at or above this amount require a phone call.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Min Notice Before Event (Hours)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                required
                value={minHours}
                onChange={(e) => {
                  setSavedMessage("");
                  setMinHours(e.target.value);
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Default:{" "}
                <strong>
                  {CANCEL_POLICY.minHoursBeforeEventForSelfCancel} hours
                </strong>
                . Orders closer than this require a call.
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}

        {savedMessage && (
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-800 inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{savedMessage}</span>
          </div>
        )}

        {/* Optional State / Home-Kitchen Disclosures (hidden unless filled in) */}
        <div className="border-t border-slate-100 pt-5 space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Optional Notices{" "}
              <span className="font-normal text-slate-500">
                (hidden by default — shown on Policies only if filled in)
              </span>
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Leave blank to keep your Policies page simple. Add text later if
              your state requires a home-kitchen disclosure or you want a
              post-pickup food-handling reminder.
            </p>
          </div>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Home-Kitchen / Cottage-Food Disclosure (Optional)
              </label>
              <textarea
                rows={2}
                value={homeKitchenNotice}
                onChange={(e) => {
                  setSavedMessage("");
                  setHomeKitchenNotice(e.target.value);
                }}
                placeholder="Leave blank to hide (example: Made in a home kitchen...)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Extra Policy / Food-Handling Note (Optional)
              </label>
              <textarea
                rows={2}
                value={customPolicyNote}
                onChange={(e) => {
                  setSavedMessage("");
                  setCustomPolicyNote(e.target.value);
                }}
                placeholder="Leave blank to hide (example: Please refrigerate perishable food promptly after pick-up or delivery.)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-5 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? "Saving..." : "Save Policy Settings"}
          </button>

          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reset to Defaults
          </button>
        </div>
      </form>

      {/* Plain-English Live Preview */}
      <div className="bg-amber-50/70 rounded-2xl border border-amber-200 p-6 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-amber-900">
          What Customers Will Experience With This Setting
        </p>
        {cancelMode === "call_only" ? (
          <p className="text-sm text-amber-950 leading-relaxed">
            <strong>Always Call to Cancel:</strong> All online Cancel and Cancel
            Request buttons are hidden. Customers always see{" "}
            <strong>Call to Cancel</strong> with your business phone number.
          </p>
        ) : cancelMode === "before_accept_only" ? (
          <p className="text-sm text-amber-950 leading-relaxed">
            <strong>Cancel Before Accepting Only (Default):</strong> Customers
            can cancel online <strong>only while Pending Confirmation</strong>{" "}
            (if under <strong>${previewTotal.toFixed(0)}</strong>, at least{" "}
            <strong>{previewHours} hours</strong> ahead, and not paused).{" "}
            <strong>Once accepted, there is no online cancel button</strong>{" "}
            — they must call you.
          </p>
        ) : (
          <p className="text-sm text-amber-950 leading-relaxed">
            <strong>Hybrid Approval:</strong> Eligible orders (under{" "}
            <strong>${previewTotal.toFixed(0)}</strong>, at least{" "}
            <strong>{previewHours} hours</strong> ahead, before groceries, and
            not paused) can be <strong>cancelled immediately</strong> while
            pending, or submitted as a <strong>Cancellation Request</strong> for
            your approval once accepted.
          </p>
        )}
        <p className="text-[11px] text-amber-800">
          Note: Published Firestore rules automatically read both your saved{" "}
          <strong>Cancellation Scenario</strong> and{" "}
          <strong>Max Order Total</strong> from Firebase (`siteSettings/policy`).
        </p>
      </div>
    </div>
  );
}

/** Admin portal section for switching cancellation scenarios and limits stored in Firebase. */
export default function PolicySettings({
  embedded = false,
}: {
  /** Renders without outer page wrapper/header when embedded inside `/admin/settings`. */
  embedded?: boolean;
}) {
  const { policy, loading } = useSiteSettings();
  const formKey = [
    loading ? "loading" : "ready",
    policy.cancelMode,
    policy.maxSelfCancelTotal,
    policy.minHoursBeforeEventForSelfCancel,
    policy.homeKitchenNotice || "",
    policy.customPolicyNote || "",
  ].join("|");

  const body = loading ? (
    <p className="text-sm text-slate-500">Loading policy settings...</p>
  ) : (
    <>
      <PolicySettingsForm key={formKey} initialPolicy={policy} />
      <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-xs text-indigo-950">
          <CalendarClock className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">
              Need different rules on weekends, holidays, or specific dates?
            </p>
            <p className="text-indigo-800 mt-0.5">
              Leave your regular policy above untouched and add a temporary or
              recurring override (weekly, monthly, or yearly).
            </p>
          </div>
        </div>
        <Link
          to="/admin/settings?tab=schedules"
          className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 shrink-0"
        >
          Scheduled Overrides
        </Link>
      </div>
    </>
  );

  if (embedded) {
    return <div className="space-y-6">{body}</div>;
  }

  return (
    <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-start gap-3">
        <div className="p-3 rounded-xl bg-amber-100 text-amber-700 shrink-0">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">
            Cancellation Policy Settings
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Switch permanently between{" "}
            <strong>Before Accepting Only (Default)</strong>,{" "}
            <strong>Hybrid Approval</strong>, or{" "}
            <strong>Always Call to Cancel</strong> — and adjust dollar and
            notice-hour limits anytime.
          </p>
        </div>
      </div>

      {body}
    </main>
  );
}
