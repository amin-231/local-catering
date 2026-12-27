/**
 * @fileoverview Admin manager for temporary or recurring settings & cancellation
 * policy overrides stored in `siteSettings/schedules`. Allows changing rules
 * for specific dates, weekly days, monthly ranges, or yearly seasons without
 * modifying regular day-to-day defaults.
 */
import { useState } from "react";
import { doc, runTransaction, serverTimestamp } from "firebase/firestore";
import {
  CalendarClock,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { db } from "../../../lib/firebase";
import {
  describeRuleOverrides,
  describeRuleSchedule,
} from "../../../lib/scheduleOverrides";
import { useSiteSettings } from "../../../lib/siteSettings";
import type { ScheduleOverrideRule } from "../../../types/settings";
import RuleEditorForm from "./RuleEditorForm";

/** Manages temporary and recurring override rules stored in `siteSettings/schedules`. */
export default function ScheduledOverridesSection() {
  const { scheduleRules } = useSiteSettings();
  const [editingRule, setEditingRule] = useState<ScheduleOverrideRule | null>(
    null,
  );
  const [showNewForm, setShowNewForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const persistRules = async (
    updater: (currentRules: ScheduleOverrideRule[]) => ScheduleOverrideRule[],
  ) => {
    setSaving(true);
    try {
      const ref = doc(db, "siteSettings", "schedules");
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        const current: ScheduleOverrideRule[] =
          snap.exists() && Array.isArray(snap.data().rules)
            ? (snap.data().rules as ScheduleOverrideRule[])
            : [];
        const nextRules = updater(current);
        tx.set(
          ref,
          { rules: nextRules, updatedAt: serverTimestamp() },
          { merge: true },
        );
      });
    } catch (err) {
      console.error("Failed to save schedule rules:", err);
      alert("Could not save scheduled overrides. Please try again.");
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRule = async (savedRule: ScheduleOverrideRule) => {
    await persistRules((current) => {
      const exists = current.some((r) => r.id === savedRule.id);
      return exists
        ? current.map((r) => (r.id === savedRule.id ? savedRule : r))
        : [...current, savedRule];
    });
    setShowNewForm(false);
    setEditingRule(null);
  };

  const handleToggleRule = async (ruleId: string) => {
    await persistRules((current) =>
      current.map((r) =>
        r.id === ruleId ? { ...r, enabled: !r.enabled } : r,
      ),
    );
  };

  const handleDeleteRule = async (rule: ScheduleOverrideRule) => {
    if (!confirm(`Delete scheduled rule "${rule.name}"?`)) return;
    await persistRules((current) => current.filter((r) => r.id !== rule.id));
  };

  return (
    <div className="space-y-5">
      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <CalendarClock className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Scheduled Overrides (Temporary &amp; Recurring)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Keep your <strong>Regular Defaults</strong> untouched while
                automatically switching delivery fees, lead time, max orders/day,
                banners, pause mode, or cancellation rules on specific days,
                weeks, months, or yearly seasons (like holidays or weekends).
              </p>
            </div>
          </div>
          {!showNewForm && !editingRule && (
            <button
              type="button"
              onClick={() => setShowNewForm(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add Override Rule
            </button>
          )}
        </div>

        <p className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 leading-relaxed">
          <strong>Which date is checked?</strong> Fees, minimums, lead time, max
          orders/day, and cancellation rules match each order&apos;s{" "}
          <strong>Pick-up / Delivery Date</strong> (not the day the customer
          clicks submit). Announcement banners and site-wide order pauses also
          show on <strong>today&apos;s</strong> date so visitors see them right
          away.
          <br />
          <strong>Priority order:</strong> Specific Date(s) override Yearly,
          which override Monthly, which override Weekly, which override your
          Regular Defaults. Only fields you fill in change.
        </p>

        {showNewForm && (
          <RuleEditorForm
            initialRule={null}
            onCancel={() => setShowNewForm(false)}
            onSave={handleSaveRule}
            saving={saving}
          />
        )}

        {editingRule && (
          <RuleEditorForm
            key={editingRule.id}
            initialRule={editingRule}
            onCancel={() => setEditingRule(null)}
            onSave={handleSaveRule}
            saving={saving}
          />
        )}

        {scheduleRules.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500 space-y-1">
            <p className="font-medium text-slate-700">
              No scheduled overrides yet.
            </p>
            <p>
              Example ideas: <em>Every Fri–Sun</em> (higher lead time or max/day
              cap), <em>Every year 12-20 to 01-05</em> (holiday banner or Call
              Only cancellation), or <em>One-time dates</em> (family vacation).
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
            {scheduleRules.map((rule) => {
              const tags = describeRuleOverrides(rule);
              return (
                <li
                  key={rule.id}
                  className={`p-4 flex flex-wrap items-start justify-between gap-3 ${
                    rule.enabled ? "bg-white" : "bg-slate-50 opacity-70"
                  }`}
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {rule.name}
                      </span>
                      <span className="text-[11px] font-medium rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 px-2 py-0.5">
                        {describeRuleSchedule(rule)}
                      </span>
                      {!rule.enabled && (
                        <span className="text-[10px] font-semibold rounded-full bg-slate-200 text-slate-700 px-2 py-0.5">
                          Paused
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {tags.map((tag, idx) => (
                        <span
                          key={idx}
                          className="text-[11px] bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleToggleRule(rule.id)}
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      {rule.enabled ? "Disable" : "Enable"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowNewForm(false);
                        setEditingRule(rule);
                      }}
                      className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-amber-50 hover:text-amber-700 cursor-pointer"
                      title="Edit rule"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleDeleteRule(rule)}
                      className="p-1.5 rounded-md border border-slate-200 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      title="Delete rule"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
