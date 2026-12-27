/**
 * @file Inline admin panel for cancelling an order, approving or declining a
 * customer cancellation request (with an optional customer-visible message),
 * and adding or editing a private admin-only note on a cancelled order.
 */
import { useState, type FormEvent } from "react";
import { Ban, CheckCircle2, Lock, X } from "lucide-react";
import {
  ADMIN_CANCEL_CUSTOMER_MESSAGES,
  ADMIN_DECLINE_REQUEST_MESSAGES,
  ADMIN_PRIVATE_CANCEL_NOTES,
} from "../../../lib/quickOptions";
import type { Order } from "../../../types/order";
import type { CancelPolicySettings } from "../../../types/settings";
import QuickOptionPicker from "../../shared/QuickOptionPicker";
import {
  approveCancelRequest,
  cancelOrder,
  declineCancelRequest,
  saveAdminCancelNote,
} from "./orderActions";

export type CancelPanelMode =
  | "cancel"
  | "approve-cancel"
  | "decline-request"
  | "edit-cancel-note";

interface CancelOrderPanelProps {
  order: Order;
  mode: CancelPanelMode;
  policy: CancelPolicySettings;
  isGroceriesLocked: boolean;
  onClose: () => void;
}

/** Handles admin cancel, approve/decline cancel requests, and private cancelled-order notes. */
export default function CancelOrderPanel({
  order,
  mode,
  policy,
  isGroceriesLocked,
  onClose,
}: CancelOrderPanelProps) {
  const [customerMessage, setCustomerMessage] = useState("");
  const [adminNote, setAdminNote] = useState(
    () => order.adminCancelNote || "",
  );
  const [forfeitDeposit, setForfeitDeposit] = useState(
    () => isGroceriesLocked && (order.depositAmount ?? 0) > 0,
  );
  const [saving, setSaving] = useState(false);

  const hasDeposit = (order.depositAmount ?? 0) > 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (mode === "decline-request") {
        const ok = await declineCancelRequest(order, customerMessage);
        if (ok) onClose();
      } else if (mode === "approve-cancel") {
        const ok = await approveCancelRequest(order, {
          customerMessage,
          adminNote,
          forfeitDeposit,
        });
        if (ok) onClose();
      } else if (mode === "cancel") {
        const ok = await cancelOrder(order, policy, {
          customerMessage,
          adminNote,
          forfeitDeposit,
        });
        if (ok) onClose();
      } else {
        await saveAdminCancelNote(order, adminNote);
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  if (mode === "edit-cancel-note") {
    return (
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-300 bg-slate-50 p-4 space-y-2.5 text-xs"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="font-semibold text-slate-900 inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-slate-600" />
            Private Admin Note (Never Shown to Customer or Receipt)
          </p>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <QuickOptionPicker
          options={ADMIN_PRIVATE_CANCEL_NOTES}
          optionsKey="adminPrivateCancelNotes"
          value={adminNote}
          onChange={setAdminNote}
          noneLabel="No note"
          otherLabel="Other"
          placeholder="e.g., Refunded via Zelle ref #12345, or ask for deposit next time"
          accent="slate"
        />
        <div className="flex items-center gap-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
          >
            {saving ? "Saving..." : "Save Private Note"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </form>
    );
  }

  if (mode === "decline-request") {
    return (
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-emerald-300 bg-emerald-50/70 p-4 space-y-2.5 text-xs"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="font-semibold text-emerald-950 inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            Decline Cancel Request (Keep Order Active)
          </p>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <QuickOptionPicker
          label="Message Sent to Customer (Optional)"
          options={ADMIN_DECLINE_REQUEST_MESSAGES}
          optionsKey="adminDeclineRequestMessages"
          value={customerMessage}
          onChange={setCustomerMessage}
          noneLabel="No message"
          otherLabel="Other"
          placeholder="Write a custom message for the customer..."
          accent="emerald"
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {saving ? "Sending..." : "Decline & Keep Order"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Back
          </button>
        </div>
      </form>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-red-300 bg-red-50/70 p-4 space-y-3 text-xs"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="font-semibold text-red-950 inline-flex items-center gap-1.5">
          <Ban className="w-4 h-4 text-red-600" />
          {mode === "approve-cancel"
            ? "Approve Cancellation Request"
            : isGroceriesLocked
              ? "Admin Override — Cancel Order After Groceries"
              : "Cancel Order"}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="text-slate-500 hover:text-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {hasDeposit && (isGroceriesLocked || mode === "approve-cancel") && (
        <div className="flex flex-wrap gap-4 bg-white/80 border border-red-200 rounded-lg px-3 py-2 text-red-950">
          <span className="font-semibold">
            Deposit (${(order.depositAmount ?? 0).toFixed(2)}):
          </span>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="radio"
              name={`deposit-${order.id}`}
              checked={!forfeitDeposit}
              onChange={() => setForfeitDeposit(false)}
            />
            Mark for refund
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="radio"
              name={`deposit-${order.id}`}
              checked={forfeitDeposit}
              onChange={() => setForfeitDeposit(true)}
            />
            Keep (non-refundable)
          </label>
        </div>
      )}

      <QuickOptionPicker
        label="Reason / Message Shown to Customer & Receipt (Optional)"
        options={ADMIN_CANCEL_CUSTOMER_MESSAGES}
        optionsKey="adminCancelCustomerMessages"
        value={customerMessage}
        onChange={setCustomerMessage}
        noneLabel="Standard message"
        otherLabel="Other"
        placeholder="Write a custom message shown to the customer..."
        accent="red"
      />

      <QuickOptionPicker
        label={
          <span className="inline-flex items-center gap-1">
            <Lock className="w-3 h-3 text-slate-500" />
            Private Admin Note (Optional — Never Shown to Customer or Receipt)
          </span>
        }
        options={ADMIN_PRIVATE_CANCEL_NOTES}
        optionsKey="adminPrivateCancelNotes"
        value={adminNote}
        onChange={setAdminNote}
        noneLabel="No note"
        otherLabel="Other"
        placeholder="e.g., Refunded via Zelle ref #12345, or ask for deposit next time"
        accent="slate"
      />

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
        >
          <Ban className="w-3.5 h-3.5" />
          {saving
            ? "Cancelling..."
            : mode === "approve-cancel"
              ? "Approve & Cancel Order"
              : "Confirm Cancel Order"}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          Back
        </button>
      </div>
    </form>
  );
}
