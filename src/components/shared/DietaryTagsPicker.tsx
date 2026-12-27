/**
 * @fileoverview Robust multi-select dietary tag picker merging a specific
 * built-in default list (permanent OR optional/on-request), admin-added custom
 * tags (`siteSettings/customOptions`), and any existing tags on the item, plus
 * an inline "Other" textbox for one-off tags.
 */
import { useMemo, useState } from "react";
import { Plus, X } from "lucide-react";
import {
  DIETARY_TAG_OPTIONS,
  mergeQuickOptions,
} from "../../lib/quickOptions";
import { useSiteSettings } from "../../lib/siteSettings";
import type { QuickOptionListKey } from "../../types/settings";

interface DietaryTagsPickerProps {
  /** Heading label above the picker. */
  label?: string;
  /** Optional short helper text shown under the label. */
  helperText?: string;
  /** Comma-separated dietary tags string matching existing menu form state. */
  value: string;
  /** Called with updated comma-separated dietary tags string. */
  onChange: (nextCommaSeparated: string) => void;
  /** Built-in default options to display first (defaults to permanent tags). */
  defaultOptions?: readonly string[];
  /** Firestore `siteSettings/customOptions` key merged after `defaultOptions`. */
  optionsKey?: QuickOptionListKey;
  /** Placeholder inside the "Other" textbox. */
  placeholder?: string;
  /** Compact spacing for inline edit rows. */
  compact?: boolean;
  /** Active pill color theme (`"emerald"` for permanent tags, `"sky"` for optional/on-request tags). */
  accent?: "emerald" | "sky";
}

const parseTags = (raw: string): string[] =>
  raw
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

/** Renders tappable dietary tag pills with selected count, clear button, and inline "Other" input. */
export default function DietaryTagsPicker({
  label = "Permanent Dietary Tags (Always true for this dish)",
  helperText,
  value,
  onChange,
  defaultOptions = DIETARY_TAG_OPTIONS,
  optionsKey = "dietaryTags",
  placeholder = "e.g., Halal, Soy-Free, Keto",
  compact = false,
  accent = "emerald",
}: DietaryTagsPickerProps) {
  const { customOptions } = useSiteSettings();
  const [showOther, setShowOther] = useState(false);
  const [customDraft, setCustomDraft] = useState("");

  const activeClass =
    accent === "sky"
      ? "bg-sky-600 text-white border-sky-600"
      : "bg-emerald-600 text-white border-emerald-600";
  const focusRing =
    accent === "sky" ? "focus:ring-sky-500" : "focus:ring-emerald-500";
  const addBtnClass =
    accent === "sky"
      ? "bg-sky-600 hover:bg-sky-700"
      : "bg-emerald-600 hover:bg-emerald-700";

  const selectedTags = useMemo(() => parseTags(value), [value]);
  const availableOptions = useMemo(
    () =>
      mergeQuickOptions(defaultOptions, [
        ...(customOptions[optionsKey] || []),
        ...selectedTags,
      ]),
    [defaultOptions, customOptions, optionsKey, selectedTags],
  );

  const isSelected = (tag: string) =>
    selectedTags.some((t) => t.toLowerCase() === tag.toLowerCase());

  const toggleTag = (tag: string) => {
    const exists = isSelected(tag);
    const next = exists
      ? selectedTags.filter((t) => t.toLowerCase() !== tag.toLowerCase())
      : [...selectedTags, tag];
    onChange(next.join(", "));
  };

  const addCustomTag = () => {
    const clean = customDraft.trim();
    if (!clean) return;
    if (!isSelected(clean)) {
      onChange([...selectedTags, clean].join(", "));
    }
    setCustomDraft("");
  };

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          className={`block font-medium text-slate-700 ${
            compact ? "text-[11px]" : "text-xs"
          }`}
        >
          {label}
        </label>
        {selectedTags.length > 0 && (
          <div className="flex items-center gap-2 text-[11px]">
            <span className="text-slate-500 font-medium">
              {selectedTags.length} selected
            </span>
            <button
              type="button"
              onClick={() => onChange("")}
              className="text-slate-500 hover:text-red-600 underline underline-offset-2 cursor-pointer"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {helperText && (
        <p className="text-[11px] text-slate-500">{helperText}</p>
      )}

      <div className="flex flex-wrap gap-1.5">
        {availableOptions.map((tag) => {
          const active = isSelected(tag);
          return (
            <button
              key={tag}
              type="button"
              onClick={() => toggleTag(tag)}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium border cursor-pointer transition-colors ${
                active
                  ? activeClass
                  : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
              }`}
            >
              <span>{tag}</span>
              {active && <X className="w-3 h-3 opacity-85" />}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setShowOther((prev) => !prev)}
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium border cursor-pointer transition-colors ${
            showOther
              ? "bg-slate-900 text-white border-slate-900"
              : "bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100"
          }`}
        >
          <Plus className="w-3 h-3" />
          Other
        </button>
      </div>

      {showOther && (
        <div className="flex items-center gap-2 pt-0.5">
          <input
            type="text"
            value={customDraft}
            onChange={(e) => setCustomDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustomTag();
              }
            }}
            placeholder={placeholder}
            className={`flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:outline-none focus:ring-2 ${focusRing}`}
          />
          <button
            type="button"
            disabled={!customDraft.trim()}
            onClick={addCustomTag}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer ${addBtnClass}`}
          >
            Add
          </button>
        </div>
      )}
    </div>
  );
}
