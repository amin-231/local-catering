/**
 * @fileoverview Interactive drag-to-select spice/hotness slider letting
 * customers or admins choose Mild, Medium, Medium-Hot, Hot, or Extra Hot.
 */
import { Flame } from "lucide-react";
import { getSpiceLevelByLabel, SPICE_LEVELS } from "../../lib/spiceAndPrefs";

interface SpiceLevelSliderProps {
  /** Label shown above the slider. */
  label?: string;
  /** Currently selected spice label (e.g., `"Medium"`). */
  value: string;
  /** Called with the selected label as the user drags or taps a stop. */
  onChange: (label: string) => void;
  /** Compact layout for per-item checkout cards and inline menu edit forms. */
  compact?: boolean;
  /** Optional hint shown under the stops (omitted in compact mode unless provided). */
  hint?: string;
}

/** Accessible range slider displaying live color-coded spice feedback and flame icons. */
export default function SpiceLevelSlider({
  label = "Spice / Hotness Level",
  value,
  onChange,
  compact = false,
  hint,
}: SpiceLevelSliderProps) {
  const current = getSpiceLevelByLabel(value);

  return (
    <div
      className={`rounded-xl border border-slate-200 bg-slate-50/70 ${
        compact ? "p-2.5 space-y-2" : "p-4 space-y-3"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`font-semibold text-slate-800 ${
            compact ? "text-[11px]" : "text-xs"
          }`}
        >
          {label}
        </span>
        <span
          className={`inline-flex items-center gap-1 rounded-full border font-semibold ${
            compact ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-0.5 text-xs"
          } ${current.badgeClass}`}
        >
          <span className="inline-flex items-center">
            {Array.from({ length: current.flameCount }).map((_, idx) => (
              <Flame
                key={idx}
                className={`${
                  compact ? "w-2.5 h-2.5" : "w-3 h-3"
                } fill-current -mr-0.5`}
              />
            ))}
          </span>
          <span className="ml-1">{current.label}</span>
        </span>
      </div>

      <input
        type="range"
        min={0}
        max={SPICE_LEVELS.length - 1}
        step={1}
        value={current.index}
        onChange={(e) => {
          const next = SPICE_LEVELS[Number(e.target.value)] || SPICE_LEVELS[1];
          onChange(next.label);
        }}
        aria-label={label}
        className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-gradient-to-r from-emerald-300 via-amber-400 to-red-600 accent-slate-900"
      />

      <div className="grid grid-cols-5 gap-1 text-center">
        {SPICE_LEVELS.map((lvl) => {
          const active = lvl.index === current.index;
          return (
            <button
              key={lvl.label}
              type="button"
              onClick={() => onChange(lvl.label)}
              className={`${
                compact ? "text-[9px]" : "text-[10px] sm:text-[11px]"
              } leading-tight cursor-pointer transition-colors ${
                active
                  ? "font-bold text-slate-900"
                  : "font-medium text-slate-500 hover:text-slate-800"
              }`}
            >
              {lvl.label}
            </button>
          );
        })}
      </div>

      {(!compact || hint) && (
        <p className="text-[11px] text-slate-500 text-center">
          {hint || `Drag the slider or tap a level — ${current.description}.`}
        </p>
      )}
    </div>
  );
}
