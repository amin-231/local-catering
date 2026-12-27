/**
 * @fileoverview Self-contained manager for unavailable / fully booked dates
 * stored in `siteSettings/availability`. Hidden when printing kitchen sheets.
 */
import { useState, type FormEvent } from "react";
import { doc, runTransaction, serverTimestamp } from "firebase/firestore";
import { CalendarX2, Plus, Trash2 } from "lucide-react";
import { formatDateTime } from "../../../lib/dateUtils";
import { db } from "../../../lib/firebase";
import { BLACKOUT_DATE_REASONS } from "../../../lib/quickOptions";
import { useSiteSettings } from "../../../lib/siteSettings";
import type { BlockedDateEntry } from "../../../types/settings";
import QuickOptionPicker from "../../shared/QuickOptionPicker";

/** Lets admins block or reopen specific calendar dates on the Checkout page. */
export default function BlackoutDatesSection() {
  const { blockedDates } = useSiteSettings();
  const [newBlockedDate, setNewBlockedDate] = useState("");
  const [newBlockedReason, setNewBlockedReason] = useState("");
  const [savingDates, setSavingDates] = useState(false);

  const handleAddBlockedDate = async (e: FormEvent) => {
    e.preventDefault();
    if (!newBlockedDate) return;

    setSavingDates(true);
    try {
      const ref = doc(db, "siteSettings", "availability");
      const added = await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        const current: BlockedDateEntry[] =
          snap.exists() && Array.isArray(snap.data().blockedDates)
            ? (snap.data().blockedDates as BlockedDateEntry[])
            : [];
        if (current.some((b) => b.date === newBlockedDate)) {
          return false;
        }
        const next = [
          ...current,
          { date: newBlockedDate, reason: newBlockedReason.trim() },
        ].sort((a, b) => a.date.localeCompare(b.date));
        tx.set(
          ref,
          { blockedDates: next, updatedAt: serverTimestamp() },
          { merge: true },
        );
        return true;
      });
      if (!added) {
        alert("That date is already marked unavailable.");
        return;
      }
      setNewBlockedDate("");
      setNewBlockedReason("");
    } catch (err) {
      console.error("Failed to save blocked date:", err);
      alert("Could not save blocked date. Please try again.");
    } finally {
      setSavingDates(false);
    }
  };

  const handleRemoveBlockedDate = async (dateToRemove: string) => {
    setSavingDates(true);
    try {
      const ref = doc(db, "siteSettings", "availability");
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        const current: BlockedDateEntry[] =
          snap.exists() && Array.isArray(snap.data().blockedDates)
            ? (snap.data().blockedDates as BlockedDateEntry[])
            : [];
        const next = current.filter((b) => b.date !== dateToRemove);
        tx.set(
          ref,
          { blockedDates: next, updatedAt: serverTimestamp() },
          { merge: true },
        );
      });
    } catch (err) {
      console.error("Failed to remove blocked date:", err);
      alert("Could not remove blocked date. Please try again.");
    } finally {
      setSavingDates(false);
    }
  };

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4 print:hidden">
      <div className="flex items-start gap-2.5">
        <CalendarX2 className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Unavailable / Fully Booked Dates
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Customers will not be able to submit online orders for these dates
            on the Checkout page.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleAddBlockedDate}
        className="flex flex-wrap items-end gap-3"
      >
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Date *
          </label>
          <input
            type="date"
            required
            value={newBlockedDate}
            onChange={(e) => setNewBlockedDate(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
          />
        </div>
        <div className="flex-1 min-w-[220px]">
          <QuickOptionPicker
            label="Reason (Optional — shown to customers)"
            options={BLACKOUT_DATE_REASONS}
            optionsKey="blackoutDateReasons"
            value={newBlockedReason}
            onChange={setNewBlockedReason}
            noneLabel="No reason"
            variant="select"
            placeholder="e.g., Fully booked — Wedding, Family Vacation"
            accent="red"
          />
        </div>
        <button
          type="submit"
          disabled={savingDates}
          className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Block Date
        </button>
      </form>

      {blockedDates.length === 0 ? (
        <p className="text-xs text-slate-500">
          No dates are currently blocked. All future dates are open for order
          requests.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
          {blockedDates.map((entry) => (
            <li
              key={entry.date}
              className="px-4 py-2.5 flex items-center justify-between gap-3 bg-white text-sm"
            >
              <div>
                <span className="font-semibold text-slate-900">
                  {formatDateTime(entry.date) || entry.date}
                </span>
                {entry.reason && (
                  <span className="text-xs text-slate-500 ml-2">
                    — {entry.reason}
                  </span>
                )}
              </div>
              <button
                type="button"
                disabled={savingDates}
                onClick={() => void handleRemoveBlockedDate(entry.date)}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:bg-red-50 hover:text-red-600 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Reopen
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
