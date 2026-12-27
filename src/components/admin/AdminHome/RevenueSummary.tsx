/**
 * @fileoverview Simple revenue, deposits, balances, and top-selling dishes
 * summary widget rendered on the Admin Dashboard.
 */
import { useMemo, useState } from "react";
import { BarChart3, DollarSign, TrendingUp } from "lucide-react";
import { getOrderTotals } from "../../../lib/orderMeta";
import type { Order } from "../../../types/order";

interface RevenueSummaryProps {
  orders: Order[];
}

/** Shows a Month vs. All-Time business snapshot calculated live from orders. */
export default function RevenueSummary({ orders }: RevenueSummaryProps) {
  const [range, setRange] = useState<"month" | "all">("month");
  // Lazy initializer avoids impure Date calls during re-render and uses local year/month.
  const [currentMonthPrefix] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });

  const scopedOrders = useMemo(() => {
    if (range === "all") return orders;
    return orders.filter((o) => {
      const raw = o.deliveryDateTime || o.orderDateTime || o.eventDate || "";
      return raw.startsWith(currentMonthPrefix);
    });
  }, [orders, range, currentMonthPrefix]);

  const stats = useMemo(() => {
    let bookedRevenue = 0;
    let collected = 0;
    let outstanding = 0;
    let depositsKept = 0;
    let activeAndCompletedCount = 0;
    let cancelledCount = 0;

    const dishMap = new Map<
      string,
      { name: string; qty: number; revenue: number }
    >();

    for (const order of scopedOrders) {
      const { depositPaid, remainingBalance } = getOrderTotals(order);

      if (order.status === "cancelled") {
        cancelledCount += 1;
        if (order.depositForfeited && (order.depositAmount ?? 0) > 0) {
          depositsKept += order.depositAmount ?? 0;
        }
        continue;
      }

      activeAndCompletedCount += 1;
      bookedRevenue += order.totalAmount;
      collected += depositPaid;
      outstanding += remainingBalance;

      for (const item of order.items) {
        const key = item.name.trim().toLowerCase();
        const existing = dishMap.get(key);
        if (existing) {
          existing.qty += item.quantity;
          existing.revenue += item.lineTotal;
        } else {
          dishMap.set(key, {
            name: item.name,
            qty: item.quantity,
            revenue: item.lineTotal,
          });
        }
      }
    }

    const topDishes = Array.from(dishMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    return {
      bookedRevenue,
      collected,
      outstanding,
      depositsKept,
      activeAndCompletedCount,
      cancelledCount,
      topDishes,
    };
  }, [scopedOrders]);

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Revenue &amp; Order Summary
            </h3>
            <p className="text-xs text-slate-500">
              Live totals across{" "}
              {range === "month" ? "this month" : "all recorded orders"} (based
              on event date).
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setRange("month")}
            className={`rounded-md px-3 py-1 font-medium cursor-pointer ${
              range === "month"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            This Month
          </button>
          <button
            type="button"
            onClick={() => setRange("all")}
            className={`rounded-md px-3 py-1 font-medium cursor-pointer ${
              range === "all"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            All Time
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            Booked Revenue
          </p>
          <p className="text-xl font-bold text-slate-900 mt-1">
            ${stats.bookedRevenue.toFixed(2)}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {stats.activeAndCompletedCount} active/completed orders
          </p>
        </div>

        <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-4">
          <p className="text-[11px] font-medium uppercase tracking-wide text-emerald-700 inline-flex items-center gap-1">
            <DollarSign className="w-3.5 h-3.5" />
            Collected
          </p>
          <p className="text-xl font-bold text-emerald-800 mt-1">
            ${stats.collected.toFixed(2)}
          </p>
          {stats.depositsKept > 0 && (
            <p className="text-[11px] text-emerald-700 mt-0.5">
              +${stats.depositsKept.toFixed(2)} kept deposits
            </p>
          )}
        </div>

        <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-4">
          <p className="text-[11px] font-medium uppercase tracking-wide text-amber-800">
            Outstanding Balance
          </p>
          <p className="text-xl font-bold text-amber-900 mt-1">
            ${stats.outstanding.toFixed(2)}
          </p>
          <p className="text-[11px] text-amber-800/80 mt-0.5">
            Yet to be collected
          </p>
        </div>

        <div className="rounded-xl bg-red-50/60 border border-red-200 p-4">
          <p className="text-[11px] font-medium uppercase tracking-wide text-red-700">
            Cancelled Orders
          </p>
          <p className="text-xl font-bold text-red-800 mt-1">
            {stats.cancelledCount}
          </p>
          <p className="text-[11px] text-red-700/80 mt-0.5">
            Excluded from booked revenue
          </p>
        </div>
      </div>

      {stats.topDishes.length > 0 && (
        <div className="space-y-2 pt-1">
          <p className="text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-amber-600" />
            Top-Selling Dishes
          </p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {stats.topDishes.map((dish, idx) => (
              <div
                key={dish.name}
                className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 truncate">
                    #{idx + 1} {dish.name}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {dish.qty} ordered
                  </p>
                </div>
                <span className="font-semibold text-emerald-700 shrink-0">
                  ${dish.revenue.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
