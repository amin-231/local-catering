/**
 * @fileoverview Non-technical Owner's Guide page inside the admin portal.
 * Supports collapsible sections, Expand All / Collapse All controls, and quick
 * jump links that automatically expand and scroll to the selected topic.
 */
import { useState } from "react";
import { BookOpen, ChevronsDownUp, ChevronsUpDown } from "lucide-react";
import CustomersAndSiteGuide from "./CustomersAndSiteGuide";
import { GuideAccordionContext } from "./GuideAccordionContext";
import MenuAndPricingGuide from "./MenuAndPricingGuide";
import OrdersAndReceiptsGuide from "./OrdersAndReceiptsGuide";
import PoliciesGuide from "./PoliciesGuide";
import PrepAndReportsGuide from "./PrepAndReportsGuide";
import SettingsGuide from "./SettingsGuide";

/** Props for {@link AdminGuide}. */
interface AdminGuideProps {
  /** Navigates directly to another admin section. */
  onNavigate: (
    page:
      | "home"
      | "menu"
      | "photos"
      | "customers"
      | "orders"
      | "prep"
      | "contact"
      | "settings"
      | "guide",
  ) => void;
}

const GUIDE_SECTIONS = [
  { id: "guide-menu", label: "Menu & Bulk Pricing" },
  { id: "guide-orders", label: "Orders & Receipts" },
  { id: "guide-prep-photos", label: "Prep, Dates, Reports & Photos" },
  { id: "guide-settings", label: "Settings & Custom Options" },
  { id: "guide-policies", label: "Policies & Why They Matter" },
  { id: "guide-customers", label: "Customers" },
  { id: "guide-public-site", label: "Customer Website" },
];

/** Renders the user-friendly, collapsible owner guide covering all storefront and admin tasks. */
export default function AdminGuide({ onNavigate }: AdminGuideProps) {
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});

  const toggleSection = (id: string) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    for (const s of GUIDE_SECTIONS) next[s.id] = true;
    setOpenSections(next);
  };

  const collapseAll = () => {
    setOpenSections({});
  };

  const jumpToSection = (id: string) => {
    setOpenSections((prev) => ({ ...prev, [id]: true }));
    requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    });
  };

  const openCount = GUIDE_SECTIONS.filter((s) => openSections[s.id]).length;

  return (
    <GuideAccordionContext.Provider value={{ openSections, toggleSection }}>
      <main className="max-w-5xl mx-auto px-4 py-8 space-y-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-3 rounded-xl bg-violet-100 text-violet-700 shrink-0">
                <BookOpen className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-2xl font-semibold text-slate-900">
                  Owner&apos;s Guide — How Everything Works
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Click any topic below to expand its instructions ({openCount}{" "}
                  of {GUIDE_SECTIONS.length} open).
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={expandAll}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <ChevronsUpDown className="w-3.5 h-3.5" />
                Expand All
              </button>
              <button
                type="button"
                onClick={collapseAll}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <ChevronsDownUp className="w-3.5 h-3.5" />
                Collapse All
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {GUIDE_SECTIONS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => jumpToSection(link.id)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  openSections[link.id]
                    ? "border-violet-300 bg-violet-50 text-violet-800"
                    : "border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700"
                }`}
              >
                {link.label}
              </button>
            ))}
          </div>
        </div>

        <MenuAndPricingGuide onOpenMenu={() => onNavigate("menu")} />
        <OrdersAndReceiptsGuide onOpenOrders={() => onNavigate("orders")} />
        <PrepAndReportsGuide
          onOpenPrep={() => onNavigate("prep")}
          onOpenPhotos={() => onNavigate("photos")}
          onOpenContact={() => onNavigate("contact")}
        />
        <SettingsGuide />
        <PoliciesGuide />
        <CustomersAndSiteGuide onOpenCustomers={() => onNavigate("customers")} />
      </main>
    </GuideAccordionContext.Provider>
  );
}
