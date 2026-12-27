/**
 * @fileoverview Form editor for creating or editing a temporary or recurring
 * settings & cancellation policy override rule (`ScheduleOverrideRule`).
 */
import { useState, type FormEvent } from "react";
import { Save, X } from "lucide-react";
import { getLocalTodayYmd } from "../../../lib/scheduleOverrides";
import type {
  CancelMode,
  ScheduleOperationsOverrides,
  ScheduleOverrideRule,
  SchedulePolicyOverrides,
  ScheduleRecurrence,
} from "../../../types/settings";

const WEEKDAYS = [
  { value: 0, label: "Sun" },
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
];

const RECURRENCE_LABELS: { value: ScheduleRecurrence; label: string }[] = [
  { value: "once", label: "Specific Date(s)" },
  { value: "weekly", label: "Every Week" },
  { value: "monthly", label: "Every Month" },
  { value: "yearly", label: "Every Year" },
];

/** Converts a `YYYY-MM-DD` or `MM-DD` string into a safe `MM-DD` value for yearly inputs. */
const toMmDd = (val: string) => {
  if (/^\d{2}-\d{2}$/.test(val)) return val;
  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val.slice(5, 10);
  return "11-01";
};

export default function RuleEditorForm({
  initialRule,
  onCancel,
  onSave,
  saving,
}: {
  initialRule: ScheduleOverrideRule | null;
  onCancel: () => void;
  onSave: (rule: ScheduleOverrideRule) => Promise<void>;
  saving: boolean;
}) {
  const [todayYmd] = useState(() => getLocalTodayYmd());
  const [name, setName] = useState(initialRule?.name || "");
  const [recurrence, setRecurrence] = useState<ScheduleRecurrence>(
    initialRule?.recurrence || "once",
  );
  const [startDate, setStartDate] = useState(
    initialRule?.startDate || todayYmd,
  );
  const [endDate, setEndDate] = useState(initialRule?.endDate || todayYmd);
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>(
    initialRule?.daysOfWeek || [5, 6, 0],
  );
  const [dayStart, setDayStart] = useState(String(initialRule?.dayStart ?? 1));
  const [dayEnd, setDayEnd] = useState(String(initialRule?.dayEnd ?? 3));
  const [monthDayStart, setMonthDayStart] = useState(
    initialRule?.monthDayStart || "12-20",
  );
  const [monthDayEnd, setMonthDayEnd] = useState(
    initialRule?.monthDayEnd || "01-05",
  );

  // Store settings overrides (blank = keep regular default)
  const o = initialRule?.operationsOverrides || {};
  const [deliveryFee, setDeliveryFee] = useState(
    o.deliveryFee !== undefined ? String(o.deliveryFee) : "",
  );
  const [freeDeliveryOver, setFreeDeliveryOver] = useState(
    o.freeDeliveryOver !== undefined ? String(o.freeDeliveryOver) : "",
  );
  const [deliveryMinOrder, setDeliveryMinOrder] = useState(
    o.deliveryMinOrder !== undefined ? String(o.deliveryMinOrder) : "",
  );
  const [defaultLeadTimeDays, setDefaultLeadTimeDays] = useState(
    o.defaultLeadTimeDays !== undefined ? String(o.defaultLeadTimeDays) : "",
  );
  const [maxOrdersPerDay, setMaxOrdersPerDay] = useState(
    o.maxOrdersPerDay !== undefined ? String(o.maxOrdersPerDay) : "",
  );
  const [pauseNewOrders, setPauseNewOrders] = useState(
    Boolean(o.pauseNewOrders),
  );
  const [announcementMessage, setAnnouncementMessage] = useState(
    o.announcementMessage || "",
  );

  // Policy settings overrides (blank = keep regular default)
  const p = initialRule?.policyOverrides || {};
  const [cancelMode, setCancelMode] = useState<"" | CancelMode>(
    p.cancelMode || "",
  );
  const [maxSelfCancelTotal, setMaxSelfCancelTotal] = useState(
    p.maxSelfCancelTotal !== undefined ? String(p.maxSelfCancelTotal) : "",
  );
  const [minHoursNotice, setMinHoursNotice] = useState(
    p.minHoursBeforeEventForSelfCancel !== undefined
      ? String(p.minHoursBeforeEventForSelfCancel)
      : "",
  );

  const [error, setError] = useState("");

  const toggleWeekday = (day: number) => {
    setDaysOfWeek((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Please enter a name for this rule (e.g., Holiday Week).");
      return;
    }

    if (recurrence === "once") {
      if (!startDate) {
        setError("Please pick a start date.");
        return;
      }
      if (endDate && endDate < startDate) {
        setError("End date cannot be earlier than start date.");
        return;
      }
    } else if (recurrence === "weekly" && daysOfWeek.length === 0) {
      setError("Please select at least one day of the week.");
      return;
    } else if (recurrence === "monthly") {
      const s = parseInt(dayStart, 10);
      const endVal = parseInt(dayEnd, 10);
      if (Number.isNaN(s) || s < 1 || s > 31 || Number.isNaN(endVal) || endVal < 1 || endVal > 31) {
        setError("Monthly days must be between 1 and 31.");
        return;
      }
    } else if (recurrence === "yearly") {
      if (!/^\d{2}-\d{2}$/.test(monthDayStart) || !/^\d{2}-\d{2}$/.test(monthDayEnd)) {
        setError("Yearly dates must use MM-DD format (for example, 11-01).");
        return;
      }
    }

    const operationsOverrides: ScheduleOperationsOverrides = {};
    if (deliveryFee.trim() !== "") {
      operationsOverrides.deliveryFee = Math.max(0, parseFloat(deliveryFee) || 0);
    }
    if (freeDeliveryOver.trim() !== "") {
      operationsOverrides.freeDeliveryOver = Math.max(
        0,
        parseFloat(freeDeliveryOver) || 0,
      );
    }
    if (deliveryMinOrder.trim() !== "") {
      operationsOverrides.deliveryMinOrder = Math.max(
        0,
        parseFloat(deliveryMinOrder) || 0,
      );
    }
    if (defaultLeadTimeDays.trim() !== "") {
      operationsOverrides.defaultLeadTimeDays = Math.max(
        0,
        parseInt(defaultLeadTimeDays, 10) || 0,
      );
    }
    if (maxOrdersPerDay.trim() !== "") {
      operationsOverrides.maxOrdersPerDay = Math.max(
        0,
        parseInt(maxOrdersPerDay, 10) || 0,
      );
    }
    if (pauseNewOrders) {
      operationsOverrides.pauseNewOrders = true;
    }
    if (announcementMessage.trim()) {
      operationsOverrides.announcementEnabled = true;
      operationsOverrides.announcementMessage = announcementMessage.trim();
    }

    const policyOverrides: SchedulePolicyOverrides = {};
    if (cancelMode) policyOverrides.cancelMode = cancelMode;
    if (maxSelfCancelTotal.trim() !== "") {
      policyOverrides.maxSelfCancelTotal = Math.max(
        1,
        parseFloat(maxSelfCancelTotal) || 1,
      );
    }
    if (minHoursNotice.trim() !== "") {
      policyOverrides.minHoursBeforeEventForSelfCancel = Math.max(
        0,
        parseInt(minHoursNotice, 10) || 0,
      );
    }

    if (
      Object.keys(operationsOverrides).length === 0 &&
      Object.keys(policyOverrides).length === 0
    ) {
      setError("Please fill in at least one setting or policy override below.");
      return;
    }

    const rule: ScheduleOverrideRule = {
      id: initialRule?.id || `rule-${Date.now()}`,
      name: trimmedName,
      enabled: initialRule?.enabled ?? true,
      recurrence,
      ...(recurrence === "once"
        ? { startDate, endDate: endDate || startDate }
        : {}),
      ...(recurrence === "weekly" ? { daysOfWeek: [...daysOfWeek].sort((a, b) => a - b) } : {}),
      ...(recurrence === "monthly"
        ? {
            dayStart: parseInt(dayStart, 10),
            dayEnd: parseInt(dayEnd, 10),
          }
        : {}),
      ...(recurrence === "yearly"
        ? {
            monthDayStart: toMmDd(monthDayStart),
            monthDayEnd: toMmDd(monthDayEnd),
          }
        : {}),
      operationsOverrides,
      policyOverrides,
    };

    await onSave(rule);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-indigo-50/40 rounded-2xl border border-indigo-200 p-6 space-y-5"
    >
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-semibold text-indigo-950">
          {initialRule ? "Edit Scheduled Override" : "New Scheduled Override"}
        </h4>
        <button
          type="button"
          onClick={onCancel}
          className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
          title="Close editor"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Name & Recurrence */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Rule Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Weekend Peak Cap, Holiday Week, Vacation"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            How Often?
          </label>
          <select
            value={recurrence}
            onChange={(e) =>
              setRecurrence(e.target.value as ScheduleRecurrence)
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            {RECURRENCE_LABELS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Schedule Timing */}
      {recurrence === "once" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Start Date *
            </label>
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                if (!endDate || endDate < e.target.value) {
                  setEndDate(e.target.value);
                }
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              End Date * (same as start for 1 day)
            </label>
            <input
              type="date"
              required
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>
        </div>
      )}

      {recurrence === "weekly" && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-slate-700">
            Repeat On These Days Every Week:
          </p>
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS.map((d) => {
              const active = daysOfWeek.includes(d.value);
              return (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => toggleWeekday(d.value)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium border cursor-pointer ${
                    active
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  {d.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {recurrence === "monthly" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Start Day of Month (1–31)
            </label>
            <input
              type="number"
              min="1"
              max="31"
              value={dayStart}
              onChange={(e) => setDayStart(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              End Day of Month (1–31; wraps if smaller)
            </label>
            <input
              type="number"
              min="1"
              max="31"
              value={dayEnd}
              onChange={(e) => setDayEnd(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>
        </div>
      )}

      {recurrence === "yearly" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Start (MM-DD)
            </label>
            <input
              type="text"
              placeholder="12-20"
              pattern="\d{2}-\d{2}"
              value={monthDayStart}
              onChange={(e) => setMonthDayStart(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Example: <code>11-01</code> for Nov 1, <code>12-20</code> for Dec
              20.
            </p>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              End (MM-DD; wraps New Year if earlier)
            </label>
            <input
              type="text"
              placeholder="01-05"
              pattern="\d{2}-\d{2}"
              value={monthDayEnd}
              onChange={(e) => setMonthDayEnd(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Example: <code>12-20</code> to <code>01-05</code> covers every
              holiday break automatically.
            </p>
          </div>
        </div>
      )}

      {/* Store Settings Overrides */}
      <div className="border-t border-indigo-200 pt-4 space-y-3">
        <p className="text-xs font-semibold text-slate-800">
          Store Settings Overrides{" "}
          <span className="font-normal text-slate-500">
            (leave blank to keep regular default)
          </span>
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Delivery Fee ($)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="Keep default"
              value={deliveryFee}
              onChange={(e) => setDeliveryFee(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Free Delivery Over ($)
            </label>
            <input
              type="number"
              min="0"
              step="1"
              placeholder="Keep default"
              value={freeDeliveryOver}
              onChange={(e) => setFreeDeliveryOver(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Delivery Minimum ($)
            </label>
            <input
              type="number"
              min="0"
              step="1"
              placeholder="Keep default"
              value={deliveryMinOrder}
              onChange={(e) => setDeliveryMinOrder(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Default Lead Time (Days)
            </label>
            <input
              type="number"
              min="0"
              step="1"
              placeholder="Keep default"
              value={defaultLeadTimeDays}
              onChange={(e) => setDefaultLeadTimeDays(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Max Orders Per Day (0 = unlimited)
            </label>
            <input
              type="number"
              min="0"
              step="1"
              placeholder="Keep default"
              value={maxOrdersPerDay}
              onChange={(e) => setMaxOrdersPerDay(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer pt-5">
            <input
              type="checkbox"
              checked={pauseNewOrders}
              onChange={(e) => setPauseNewOrders(e.target.checked)}
              className="rounded border-slate-300"
            />
            Pause new online orders
          </label>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Announcement Banner Message (auto-shows on matching days)
          </label>
          <input
            type="text"
            placeholder="e.g., Holiday peak season — please book 4 days ahead!"
            value={announcementMessage}
            onChange={(e) => setAnnouncementMessage(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
          />
        </div>
      </div>

      {/* Policy Overrides */}
      <div className="border-t border-indigo-200 pt-4 space-y-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-slate-800">
            Cancellation Policy Overrides{" "}
            <span className="font-normal text-slate-500">
              (leave blank to keep regular policy)
            </span>
          </p>
          <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 leading-relaxed">
            <strong>Note:</strong> Stricter rules (e.g., switching to{" "}
            <em>Call Only</em> or lowering the max total on holidays) work
            automatically. Because Firestore security rules check your base{" "}
            <strong>Cancellation Policy</strong> ceiling, loosening a limit
            above the base policy requires updating the base policy itself.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Cancel Scenario
            </label>
            <select
              value={cancelMode}
              onChange={(e) =>
                setCancelMode(e.target.value as "" | CancelMode)
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
            >
              <option value="">Keep default</option>
              <option value="before_accept_only">Before Accept Only</option>
              <option value="hybrid">Hybrid Approval</option>
              <option value="call_only">Call Only</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Max Cancel Total ($)
            </label>
            <input
              type="number"
              min="1"
              step="1"
              placeholder="Keep default"
              value={maxSelfCancelTotal}
              onChange={(e) => setMaxSelfCancelTotal(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Min Notice (Hours)
            </label>
            <input
              type="number"
              min="0"
              step="1"
              placeholder="Keep default"
              value={minHoursNotice}
              onChange={(e) => setMinHoursNotice(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          {saving ? "Saving..." : initialRule ? "Update Rule" : "Save Rule"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

