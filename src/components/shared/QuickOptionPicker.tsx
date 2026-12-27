/**
 * @fileoverview Reusable quick-pick selector supporting preset choices plus an
 * "Other" option with an inline custom textbox. Keeps values plain strings so
 * existing Firestore fields stay 100% unchanged.
 */
import { useState, type ReactNode } from "react";
import { mergeQuickOptions } from "../../lib/quickOptions";
import { useSiteSettings } from "../../lib/siteSettings";
import type { QuickOptionListKey } from "../../types/settings";

interface QuickOptionPickerProps {
  /** Optional label rendered above the picker. */
  label?: ReactNode;
  /** Preset string options shown first. */
  options: readonly string[];
  /** Optional Firestore custom-options key to merge admin-added choices after `options`. */
  optionsKey?: QuickOptionListKey;
  /** Current selected or typed value. */
  value: string;
  /** Called whenever a preset is clicked or custom text is edited. */
  onChange: (value: string) => void;
  /** Optional label for an explicit empty/none choice. */
  noneLabel?: string;
  /** Label shown for the custom input option. */
  otherLabel?: string;
  /** Placeholder shown inside the custom textbox when "Other" is active. */
  placeholder?: string;
  /** Visual layout: `"pills"` (tap-friendly buttons) or `"select"` (compact dropdown). */
  variant?: "pills" | "select";
  /** Accent focus/active ring styling. */
  accent?: "slate" | "amber" | "red" | "emerald" | "indigo";
  /** Marks the field required when rendered as a dropdown or custom input. */
  required?: boolean;
}

const ACTIVE_PILL_CLASS: Record<NonNullable<QuickOptionPickerProps["accent"]>, string> = {
  slate: "bg-slate-900 text-white border-slate-900",
  amber: "bg-amber-600 text-white border-amber-600",
  red: "bg-red-600 text-white border-red-600",
  emerald: "bg-emerald-700 text-white border-emerald-700",
  indigo: "bg-indigo-600 text-white border-indigo-600",
};

const FOCUS_RING_CLASS: Record<NonNullable<QuickOptionPickerProps["accent"]>, string> = {
  slate: "focus:ring-slate-500",
  amber: "focus:ring-amber-500",
  red: "focus:ring-red-400",
  emerald: "focus:ring-emerald-500",
  indigo: "focus:ring-indigo-500",
};

const OTHER_SENTINEL = "__OTHER__";

/**
 * Lets users pick from common presets in one tap/click, or choose "Other"
 * to type a custom value in an empty textbox.
 */
export default function QuickOptionPicker({
  label,
  options,
  optionsKey,
  value,
  onChange,
  noneLabel,
  otherLabel = "Other",
  placeholder = "Type your reason or value...",
  variant = "pills",
  accent = "slate",
  required = false,
}: QuickOptionPickerProps) {
  const { customOptions } = useSiteSettings();
  const mergedOptions = optionsKey
    ? mergeQuickOptions(options, customOptions[optionsKey])
    : options;
  const isPreset = mergedOptions.includes(value);
  const [otherSelected, setOtherSelected] = useState(
    () => value.trim() !== "" && !mergedOptions.includes(value),
  );

  // Derive whether "Other" textbox should be displayed.
  const showOtherInput =
    otherSelected || (value.trim() !== "" && !isPreset);

  const handleSelectPreset = (option: string) => {
    setOtherSelected(false);
    onChange(option);
  };

  const handleSelectOther = () => {
    setOtherSelected(true);
    // Clear preset text so the user gets an empty textbox to type into.
    if (isPreset) {
      onChange("");
    }
  };

  const handleSelectNone = () => {
    setOtherSelected(false);
    onChange("");
  };

  const activePillClass = ACTIVE_PILL_CLASS[accent];
  const focusRingClass = FOCUS_RING_CLASS[accent];

  if (variant === "select") {
    const selectValue = showOtherInput
      ? OTHER_SENTINEL
      : isPreset
        ? value
        : noneLabel !== undefined
          ? ""
          : OTHER_SENTINEL;

    return (
      <div className="space-y-1.5">
        {label && (
          <label className="block text-xs font-medium text-slate-600">
            {label}
          </label>
        )}
        <select
          required={required && !showOtherInput}
          value={selectValue}
          onChange={(e) => {
            const next = e.target.value;
            if (next === OTHER_SENTINEL) {
              handleSelectOther();
            } else if (next === "") {
              handleSelectNone();
            } else {
              handleSelectPreset(next);
            }
          }}
          className={`w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 ${focusRingClass}`}
        >
          {noneLabel !== undefined && <option value="">{noneLabel}</option>}
          {mergedOptions.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
          <option value={OTHER_SENTINEL}>{otherLabel}...</option>
        </select>

        {showOtherInput && (
          <input
            type="text"
            required={required}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className={`w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${focusRingClass}`}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {label && (
        <p className="text-[11px] font-medium text-slate-700">{label}</p>
      )}
      <div className="flex flex-wrap gap-1.5">
        {noneLabel !== undefined && (
          <button
            type="button"
            onClick={handleSelectNone}
            className={`rounded-full px-2.5 py-1 text-[11px] font-medium border cursor-pointer transition-colors ${
              !showOtherInput && value === ""
                ? activePillClass
                : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"
            }`}
          >
            {noneLabel}
          </button>
        )}
        {mergedOptions.map((opt) => {
          const active = !showOtherInput && value === opt;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => handleSelectPreset(opt)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium border cursor-pointer transition-colors ${
                active
                  ? activePillClass
                  : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
              }`}
            >
              {opt}
            </button>
          );
        })}
        <button
          type="button"
          onClick={handleSelectOther}
          className={`rounded-full px-2.5 py-1 text-[11px] font-medium border cursor-pointer transition-colors ${
            showOtherInput
              ? activePillClass
              : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
          }`}
        >
          {otherLabel}
        </button>
      </div>

      {showOtherInput && (
        <input
          type="text"
          required={required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${focusRingClass}`}
        />
      )}
    </div>
  );
}
