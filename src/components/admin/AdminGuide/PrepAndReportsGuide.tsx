/**
 * @fileoverview Plain-English Owner's Guide section covering Kitchen Prep &
 * Shopping Totals, Printable Delivery Run Sheets, CSV Export, Unavailable /
 * Blackout Dates, the Dashboard Revenue Summary, and the Real Photos Gallery.
 */
import {
  ArrowRight,
  BarChart3,
  CalendarX2,
  Camera,
  Download,
  ShoppingBasket,
} from "lucide-react";
import GuideSectionCard from "./GuideSectionCard";

interface PrepAndReportsGuideProps {
  onOpenPrep: () => void;
  onOpenPhotos: () => void;
  onOpenContact: () => void;
}

/** Explains kitchen prep planning, blackout dates, CSV export, reports, and real photos. */
export default function PrepAndReportsGuide({
  onOpenPrep,
  onOpenPhotos,
  onOpenContact,
}: PrepAndReportsGuideProps) {
  return (
    <GuideSectionCard
      id="guide-prep-photos"
      icon={<ShoppingBasket className="w-5 h-5" />}
      iconBgClass="bg-sky-100 text-sky-700"
      title="Prep Sheets, Blackout Dates, Reports & Real Photos"
      subtitle="Tools that save shopping time, protect your calendar, track income, and show off real homemade food."
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5">
          <p className="font-semibold text-slate-900 inline-flex items-center gap-1.5 text-xs">
            <ShoppingBasket className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            Dish Totals &amp; Printable Run Sheet
          </p>
          <p className="text-xs text-slate-600">
            In <strong>Prep &amp; Dates</strong>, pick <em>Today</em>,{" "}
            <em>Tomorrow</em>, <em>This Weekend</em>, or a custom range. The
            page automatically adds up every dish across active orders so you
            know exactly what to buy, then lists deliveries and pick-ups with
            Maps links and balances. Click <strong>Print Kitchen Sheet</strong>{" "}
            for a clean paper checklist.
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5">
          <p className="font-semibold text-slate-900 inline-flex items-center gap-1.5 text-xs">
            <Download className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            Export Orders CSV
          </p>
          <p className="text-xs text-slate-600">
            Click <strong>Export All Orders CSV</strong> on{" "}
            <strong>Prep &amp; Dates</strong> anytime to download a
            spreadsheet backup (opens in Excel or Google Sheets) containing
            every order, customer, item, payment, and note.
          </p>
        </div>

        <div className="rounded-xl bg-red-50/40 border border-red-200 p-4 space-y-1.5">
          <p className="font-semibold text-red-900 inline-flex items-center gap-1.5 text-xs">
            <CalendarX2 className="w-3.5 h-3.5 text-red-600 shrink-0" />
            Unavailable / Fully Booked Dates
          </p>
          <p className="text-xs text-red-800">
            Mark any busy wedding day or vacation date as{" "}
            <strong>Unavailable</strong> (with an optional customer-visible
            reason). Customers on <strong>Checkout</strong> will see the reason
            and cannot submit an order request for that date. Click{" "}
            <strong>Reopen</strong> anytime to unlock it again.
          </p>
        </div>

        <div className="rounded-xl bg-emerald-50/40 border border-emerald-200 p-4 space-y-1.5">
          <p className="font-semibold text-emerald-900 inline-flex items-center gap-1.5 text-xs">
            <BarChart3 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            Revenue &amp; Top Dishes Summary
          </p>
          <p className="text-xs text-emerald-800">
            On the Admin <strong>Home</strong> dashboard, switch between{" "}
            <em>This Month</em> and <em>All Time</em> to see booked revenue,
            collected payments/deposits, kept deposits, outstanding balances,
            and your top 5 best-selling dishes.
          </p>
        </div>
      </div>

      <div className="rounded-xl bg-rose-50/60 border border-rose-200 p-4 space-y-1.5">
        <p className="font-semibold text-rose-950 inline-flex items-center gap-1.5 text-xs">
          <Camera className="w-3.5 h-3.5 text-rose-600 shrink-0" />
          Two Separate Photo Libraries (Menu Library vs. Real Kitchen Photos)
        </p>
        <p className="text-xs text-rose-900">
          Under the <strong>Photos</strong> tab,{" "}
          <strong>Menu Photo Library</strong> holds reusable dish photos
          (organized by category — upload, paste, or search online).{" "}
          <strong>Real Photos (Home Gallery)</strong> is strictly for{" "}
          <em>authentic photos you took yourself</em> (no online search or
          links), showcased on your public Home page under{" "}
          <em>Fresh From Our Kitchen</em>.
        </p>
      </div>

      <div className="rounded-xl bg-teal-50/60 border border-teal-200 p-4 space-y-1.5">
        <p className="font-semibold text-teal-950 text-xs">
          Contact Info Tab
        </p>
        <p className="text-xs text-teal-900">
          Use the <strong>Contact</strong> tab to set your public phone number,
          email, pick-up area, and hours (shown in the footer, About, Policies,
          My Orders, and printed receipts). For fees, tax, policies, schedules,
          and custom options, see the{" "}
          <strong>Settings, Custom Options &amp; Scheduled Overrides</strong>{" "}
          section below.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onOpenPrep}
          className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700 cursor-pointer"
        >
          Open Prep &amp; Dates
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onOpenPhotos}
          className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
        >
          Open Photos
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onOpenContact}
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 cursor-pointer"
        >
          Open Contact
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </GuideSectionCard>
  );
}
