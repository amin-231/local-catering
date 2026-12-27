/**
 * @fileoverview Reusable collapsible visual card wrapper used for each topic
 * section inside the non-technical Owner's Guide page.
 */
import type { ReactNode } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useGuideAccordion } from "./GuideAccordionContext";

/** Props for {@link GuideSectionCard}. */
interface GuideSectionCardProps {
  /** HTML anchor ID used by quick-jump links and accordion state. */
  id: string;
  /** Icon rendered inside the tinted badge next to the heading. */
  icon: ReactNode;
  /** Tailwind background/text classes for the icon badge. */
  iconBgClass: string;
  /** Section title shown to the owner. */
  title: string;
  /** Short one-line summary of what this section explains. */
  subtitle: string;
  children: ReactNode;
}

/** Displays a titled, collapsible card section for the Owner's Guide. */
export default function GuideSectionCard({
  id,
  icon,
  iconBgClass,
  title,
  subtitle,
  children,
}: GuideSectionCardProps) {
  const { isOpen, onToggle } = useGuideAccordion(id);

  return (
    <section
      id={id}
      className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden scroll-mt-20"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className={`w-full text-left px-6 py-5 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors cursor-pointer ${
          isOpen ? "border-b border-slate-100" : ""
        }`}
      >
        <div className="flex items-start gap-3 min-w-0">
          <div
            className={`p-2.5 rounded-xl shrink-0 ${iconBgClass}`}
            aria-hidden="true"
          >
            {icon}
          </div>
          <div className="min-w-0">
            <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
            <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 shrink-0">
          {isOpen ? (
            <>
              Hide
              <ChevronUp className="w-3.5 h-3.5" />
            </>
          ) : (
            <>
              Read
              <ChevronDown className="w-3.5 h-3.5" />
            </>
          )}
        </span>
      </button>

      {isOpen && (
        <div className="p-6 space-y-4 text-sm text-slate-700 leading-relaxed">
          {children}
        </div>
      )}
    </section>
  );
}
