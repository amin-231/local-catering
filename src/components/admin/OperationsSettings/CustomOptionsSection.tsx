/**
 * @fileoverview Admin manager for adding/removing custom selectable options on
 * top of the built-in developer defaults across every quick-pick list in the app.
 * Stored in Firestore at `siteSettings/customOptions`.
 */
import { useState, type FormEvent } from "react";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { ListPlus, Lock, Plus, X } from "lucide-react";
import { db } from "../../../lib/firebase";
import {
  QUICK_OPTION_LISTS,
  type QuickOptionListMeta,
} from "../../../lib/quickOptions";
import { useSiteSettings } from "../../../lib/siteSettings";
import type { QuickOptionListKey } from "../../../types/settings";

function OptionListCard({
  meta,
  customList,
  saving,
  onAdd,
  onRemove,
}: {
  meta: QuickOptionListMeta;
  customList: string[];
  saving: boolean;
  onAdd: (key: QuickOptionListKey, text: string) => Promise<void>;
  onRemove: (key: QuickOptionListKey, text: string) => Promise<void>;
}) {
  const [input, setInput] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    const trimmed = input.trim();
    if (!trimmed) return;

    const lower = trimmed.toLowerCase();
    const existsInDefaults = meta.defaults.some(
      (d) => d.trim().toLowerCase() === lower,
    );
    const existsInCustom = customList.some(
      (c) => c.trim().toLowerCase() === lower,
    );

    if (existsInDefaults) {
      setError(`"${trimmed}" is already included as a built-in option.`);
      return;
    }
    if (existsInCustom) {
      setError(`"${trimmed}" is already in your custom options.`);
      return;
    }

    await onAdd(meta.key, trimmed);
    setInput("");
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="text-sm font-semibold text-slate-900">{meta.title}</h4>
          <p className="text-xs text-slate-500 mt-0.5">{meta.description}</p>
        </div>
        <span
          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${
            meta.scope === "Admin Only (Internal)"
              ? "bg-slate-100 text-slate-700 border-slate-300"
              : "bg-sky-50 text-sky-800 border-sky-200"
          }`}
        >
          {meta.scope}
        </span>
      </div>

      {/* Original / Built-in options (protected) */}
      <div className="space-y-1.5">
        <p className="text-[11px] font-medium text-slate-500 inline-flex items-center gap-1">
          <Lock className="w-3 h-3" />
          Built-in Defaults (always kept)
        </p>
        <div className="flex flex-wrap gap-1.5">
          {meta.defaults.map((opt) => (
            <span
              key={opt}
              className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-1 text-[11px] text-slate-600"
            >
              {opt}
            </span>
          ))}
        </div>
      </div>

      {/* Admin's Custom Options */}
      <div className="space-y-1.5 border-t border-slate-100 pt-3">
        <p className="text-[11px] font-medium text-indigo-800">
          Your Custom Options ({customList.length})
        </p>
        {customList.length === 0 ? (
          <p className="text-[11px] text-slate-400">
            No custom options added yet.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {customList.map((opt) => (
              <span
                key={opt}
                className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 pl-2.5 pr-1.5 py-1 text-[11px] font-medium text-indigo-900"
              >
                {opt}
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void onRemove(meta.key, opt)}
                  className="rounded-full p-0.5 text-indigo-500 hover:bg-indigo-200 hover:text-indigo-900 cursor-pointer disabled:opacity-50"
                  title={`Remove "${opt}"`}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => {
            setError("");
            setInput(e.target.value);
          }}
          placeholder={meta.placeholder}
          className="flex-1 min-w-[200px] rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <button
          type="submit"
          disabled={saving || !input.trim()}
          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Option
        </button>
      </form>

      {error && <p className="text-[11px] text-red-600">{error}</p>}
    </div>
  );
}

/** Lets the admin add/remove extra quick-pick choices while preserving built-in defaults. */
export default function CustomOptionsSection() {
  const { customOptions } = useSiteSettings();
  const [saving, setSaving] = useState(false);

  const persist = async (nextLists: typeof customOptions) => {
    setSaving(true);
    try {
      await setDoc(
        doc(db, "siteSettings", "customOptions"),
        { lists: nextLists, updatedAt: serverTimestamp() },
        { merge: true },
      );
    } catch (err) {
      console.error("Failed to save custom options:", err);
      alert("Could not save custom option. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleAdd = async (key: QuickOptionListKey, text: string) => {
    const existing = customOptions[key] || [];
    await persist({
      ...customOptions,
      [key]: [...existing, text],
    });
  };

  const handleRemove = async (key: QuickOptionListKey, text: string) => {
    const existing = customOptions[key] || [];
    await persist({
      ...customOptions,
      [key]: existing.filter((item) => item !== text),
    });
  };

  return (
    <div className="space-y-5">
      <div className="bg-indigo-50/60 border border-indigo-200 rounded-2xl p-5 flex items-start gap-3">
        <ListPlus className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
        <div className="text-xs text-indigo-950 space-y-1">
          <p className="font-semibold">
            Customize Your Selectable Quick-Pick Options
          </p>
          <p className="text-indigo-800 leading-relaxed">
            Every built-in option stays safely locked as an original default.
            Add your own custom options below for any dropdown or quick-pick
            list — they appear immediately across your admin portal and customer
            pages (and users can still pick <strong>Other</strong> anytime).
          </p>
        </div>
      </div>

      <div className="grid gap-4">
        {QUICK_OPTION_LISTS.map((meta) => (
          <OptionListCard
            key={meta.key}
            meta={meta}
            customList={customOptions[meta.key] || []}
            saving={saving}
            onAdd={handleAdd}
            onRemove={handleRemove}
          />
        ))}
      </div>
    </div>
  );
}
