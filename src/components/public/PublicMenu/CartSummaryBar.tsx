/**
 * @fileoverview Floating bottom cart summary bar shown on the public menu when
 * at least one item is in the cart.
 */
import { ArrowRight, ShoppingBag } from "lucide-react";

/** Props for {@link CartSummaryBar}. */
interface CartSummaryBarProps {
  /** Total quantity of items currently in the cart. */
  totalCount: number;
  /** Estimated order total calculated with tiered pricing. */
  estimatedTotal: number;
  /** Callback triggered when the user clicks "Go to Checkout". */
  onGoToCheckout: () => void;
}

/**
 * Displays a sticky summary of the customer's cart count and estimated total,
 * with a primary action button to proceed to checkout.
 */
export default function CartSummaryBar({
  totalCount,
  estimatedTotal,
  onGoToCheckout,
}: CartSummaryBarProps) {
  return (
    <div className="fixed bottom-4 left-4 right-4 z-30 max-w-2xl mx-auto">
      <div className="bg-slate-900 text-white rounded-2xl px-5 py-3.5 shadow-xl flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShoppingBag className="w-5 h-5 text-amber-400" />
          <div className="text-sm">
            <p className="font-semibold">
              {totalCount} {totalCount === 1 ? "item" : "items"} in cart
            </p>
            <p className="text-xs text-slate-300">
              Est. total: ${estimatedTotal.toFixed(2)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onGoToCheckout}
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm px-4 py-2 cursor-pointer transition-colors"
        >
          Go to Checkout
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
