/**
 * @file Inline panel used both when accepting a new order (offering an optional
 * toggle to pause customer self-cancellation immediately) and when toggling or
 * editing the cancel pause on an already-accepted order.
 */
import { useState } from "react";
import { CheckCircle2, Lock, Unlock } from "lucide-react";
import { ADMIN_PAUSE_CANCEL_NOTES } from "../../../lib/quickOptions";
import { useSiteSettings } from "../../../lib/siteSettings";
import type { Order } from "../../../types/order";
import QuickOptionPicker from "../../shared/QuickOptionPicker";
import {
  advanceOrderStatus,
  updateCustomerCancelPause,
} from "./orderActions";
import { getCustomerCancelEligibility } from "./orderUtils";

interface AcceptOrCancelPauseFormProps {
  order: Order;
  /** `"accept"` confirms accepting a pending order; `"cancel-lock"` manages an accepted order's pause flag. */
  mode: "accept" | "cancel-lock";
  onClose: () => void;
}

/**
 * Renders an inline form letting the admin pause/remove the customer's online
 * Cancel button (with an optional customer-visible note) either while accepting
 * an order or anytime after accepting before groceries are purchased.
 */
export default function AcceptOrCancelPauseForm({
  order,
  mode,
  onClose,
}: AcceptOrCancelPauseFormProps) {
  const [pauseCancel, setPauseCancel] = useState(
    Boolean(order.customerCancelPaused),
  );
  const [note, setNote] = useState(order.customerCancelPausedNote || "");
  const [saving, setSaving] = useState(false);

  const { policy } = useSiteSettings();
  // Check whether automatic rules (live policy limits) already block self-cancel.
  const eligibilityWithoutPause = getCustomerCancelEligibility(
    {
      ...order,
      customerCancelPaused: false,
    },
    undefined,
    policy,
  );

  const handleConfirmAccept = async () => {
    setSaving(true);
    try {
      await advanceOrderStatus(order, "accepted", {
        pauseCustomerCancel: pauseCancel,
        pauseNote: note,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleSavePauseState = async (nextPaused: boolean) => {
    setSaving(true);
    try {
      const ok = await updateCustomerCancelPause(order, nextPaused, note);
      if (ok) onClose();
    } finally {
      setSaving(false);
    }
  };

  if (mode === "accept") {
    return (
      <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 space-y-3">
        <div className="flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-indigo-700 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-indigo-950">
              Accept Order for {order.customerName}
            </p>
            <p className="text-[11px] text-indigo-800">
              Optionally pause the customer&apos;s online Cancel button right
              away if this booking holds a special date or requires calling you
              first.
            </p>
          </div>
        </div>

        <label className="flex items-start gap-2 text-xs text-slate-800 cursor-pointer">
          <input
            type="checkbox"
            checked={pauseCancel}
            onChange={(e) => setPauseCancel(e.target.checked)}
            className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span>
            <strong>Pause / remove online Cancel button</strong> (customer must
            call to cancel)
          </span>
        </label>

        {pauseCancel && (
          <div className="pl-6">
            <QuickOptionPicker
              label="Optional message shown to customer"
              options={ADMIN_PAUSE_CANCEL_NOTES}
              optionsKey="adminPauseCancelNotes"
              value={note}
              onChange={setNote}
              noneLabel="No message"
              otherLabel="Other"
              placeholder="Write a custom message..."
              accent="indigo"
            />
          </div>
        )}

        {!eligibilityWithoutPause.canSelfCancel && (
          <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
            <strong>Heads up:</strong> Automatic policy rules already block
            online cancellation right now ({eligibilityWithoutPause.reasons.join(" ")}).
            Checking the box above keeps it paused even if the total or date
            changes later.
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            disabled={saving}
            onClick={handleConfirmAccept}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {saving ? "Accepting..." : "Confirm Accept"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-3">
      <div className="flex items-start gap-2.5">
        <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="text-xs font-semibold text-amber-950">
            {order.customerCancelPaused
              ? "Online Cancellation Is Paused for This Order"
              : "Pause Online Cancellation"}
          </p>
          <p className="text-[11px] text-amber-800">
            {order.customerCancelPaused
              ? "Customers see a Call to Cancel notice on My Orders. You can update the note or re-enable online cancellation anytime before groceries are purchased."
              : "Temporarily remove the customer's online Cancel button so they must call you first to cancel or make changes."}
          </p>
        </div>
      </div>

      <QuickOptionPicker
        label="Optional message shown to customer when paused"
        options={ADMIN_PAUSE_CANCEL_NOTES}
        optionsKey="adminPauseCancelNotes"
        value={note}
        onChange={setNote}
        noneLabel="No message"
        otherLabel="Other"
        placeholder="Write a custom message..."
        accent="amber"
      />

      {!eligibilityWithoutPause.canSelfCancel && (
        <p className="text-[11px] text-amber-900 bg-white/80 border border-amber-200 rounded-lg px-2.5 py-1.5">
          <strong>Note:</strong> Even if unpaused, automatic policy rules still
          block online cancellation right now ({eligibilityWithoutPause.reasons.join(" ")}).
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          disabled={saving}
          onClick={() => handleSavePauseState(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60 cursor-pointer"
        >
          <Lock className="w-3.5 h-3.5" />
          {saving
            ? "Saving..."
            : order.customerCancelPaused
              ? "Save Paused Note"
              : "Pause Online Cancel"}
        </button>

        {order.customerCancelPaused && (
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSavePauseState(false)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-60 cursor-pointer"
          >
            <Unlock className="w-3.5 h-3.5" />
            Allow Online Cancel
          </button>
        )}

        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          Close
        </button>
      </div>
    </div>
  );
}
