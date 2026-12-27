/**
 * @fileoverview Lightweight React context coordinating expand/collapse state for
 * every {@link GuideSectionCard} inside the Owner's Guide.
 */
import { createContext, useContext } from "react";

export interface GuideAccordionContextValue {
  openSections: Record<string, boolean>;
  toggleSection: (id: string) => void;
}

export const GuideAccordionContext =
  createContext<GuideAccordionContextValue | null>(null);

export function useGuideAccordion(id: string) {
  const ctx = useContext(GuideAccordionContext);
  if (!ctx) {
    return { isOpen: true, onToggle: () => {} };
  }
  return {
    isOpen: Boolean(ctx.openSections[id]),
    onToggle: () => ctx.toggleSection(id),
  };
}
