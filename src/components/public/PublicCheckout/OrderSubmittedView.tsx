/**
 * @fileoverview Post-checkout confirmation screen shown after a customer
 * submits an order request.
 */
import { ArrowRight, CheckCircle2, ClipboardList } from "lucide-react";

/** Props for {@link OrderSubmittedView}. */
interface OrderSubmittedViewProps {
  /** Persistent order number saved on the newly submitted order (e.g. `LC-A1B2C3D4`). */
  orderNumber: string;
  /** Navigates to the customer's order history page. */
  onGoToMyOrders: () => void;
  /** Returns to the public menu page. */
  onBackToMenu: () => void;
}

/**
 * Displays a confirmation message with the persistent order number
 * and navigation buttons for viewing orders or returning to the menu.
 */
export default function OrderSubmittedView({
  orderNumber,
  onGoToMyOrders,
  onBackToMenu,
}: OrderSubmittedViewProps) {
  return (
    <main className="max-w-xl mx-auto px-4 py-12 sm:py-16">
      <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-10 shadow-sm text-center space-y-6">
        <div className="h-16 w-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-9 h-9" />
        </div>

        <div className="space-y-2">
          <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-3 py-0.5 text-[11px] font-medium text-emerald-700">
            Thank You
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Order Request Received!
          </h1>
          <p className="text-sm text-slate-600">
            We&apos;ve received your request and will review availability
            shortly.
          </p>
        </div>

        <div className="rounded-2xl bg-amber-50/70 border border-amber-200/80 px-5 py-4 space-y-1">
          <p className="text-[11px] font-medium uppercase tracking-wider text-amber-800">
            Your Order Number
          </p>
          <p className="font-mono text-xl font-bold text-slate-900 tracking-wide">
            #{orderNumber}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={onGoToMyOrders}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 transition-colors cursor-pointer"
          >
            <ClipboardList className="w-4 h-4" />
            View My Orders
          </button>
          <button
            type="button"
            onClick={onBackToMenu}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Back to Menu
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </main>
  );
}
