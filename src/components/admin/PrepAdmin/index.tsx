/**
 * @fileoverview Admin "Prep & Dates" page coordinating date filters, dish prep
 * aggregation, daily capacity warnings, CSV export, {@link RunSheetSection},
 * and {@link BlackoutDatesSection}.
 */
import { useMemo, useState } from "react";
import { AlertTriangle, Download, Printer, ShoppingBasket } from "lucide-react";
import { parseDateSafe } from "../../../lib/dateUtils";
import { getOrderNumber } from "../../../lib/orderMeta";
import { getEffectiveOperations } from "../../../lib/scheduleOverrides";
import { useSiteSettings } from "../../../lib/siteSettings";
import { useOrdersData } from "../OrdersAdmin/useOrdersData";
import BlackoutDatesSection from "./BlackoutDatesSection";
import {
  exportOrdersToCsv,
  getOrderDateYMD,
  toYMD,
  type DatePreset,
} from "./prepUtils";
import RunSheetSection from "./RunSheetSection";

/** Kitchen prep aggregator, delivery run sheet, CSV export, and blackout dates page. */
export default function PrepAdmin() {
  const { orders } = useOrdersData();
  const { blockedDates, operations, scheduleRules } = useSiteSettings();

  const [preset, setPreset] = useState<DatePreset>("upcoming");
  // Capture local today once on mount to keep range calculation pure and timezone-safe.
  const [todayYmd] = useState(() => toYMD(new Date()));
  const [customStart, setCustomStart] = useState(() => toYMD(new Date()));
  const [customEnd, setCustomEnd] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return toYMD(d);
  });
  const [includePending, setIncludePending] = useState(false);

  const rangeBounds = useMemo(() => {
    const today = parseDateSafe(todayYmd);
    if (!today) return { start: todayYmd, end: "9999-12-31" };
    today.setHours(0, 0, 0, 0);

    if (preset === "today") return { start: todayYmd, end: todayYmd };
    if (preset === "tomorrow") {
      const t = new Date(today);
      t.setDate(t.getDate() + 1);
      const s = toYMD(t);
      return { start: s, end: s };
    }
    if (preset === "weekend") {
      const day = today.getDay(); // 0=Sun..6=Sat
      const sat = new Date(today);
      const offsetToSat = day === 0 ? -1 : 6 - day;
      sat.setDate(sat.getDate() + offsetToSat);
      const sun = new Date(sat);
      sun.setDate(sat.getDate() + 1);
      return { start: toYMD(sat), end: toYMD(sun) };
    }
    if (preset === "custom") {
      return { start: customStart, end: customEnd };
    }
    return { start: todayYmd, end: "9999-12-31" };
  }, [preset, customStart, customEnd, todayYmd]);

  const matchingOrders = useMemo(() => {
    return orders
      .filter((order) => {
        if (order.status === "cancelled" || order.status === "completed") {
          return false;
        }
        if (!includePending && order.status === "not_yet_accepted") {
          return false;
        }
        const dateYmd = getOrderDateYMD(order);
        if (!dateYmd) return false;
        return dateYmd >= rangeBounds.start && dateYmd <= rangeBounds.end;
      })
      .sort((a, b) => {
        const aTime = a.deliveryDateTime || a.eventDate || "";
        const bTime = b.deliveryDateTime || b.eventDate || "";
        return aTime.localeCompare(bTime);
      });
  }, [orders, includePending, rangeBounds]);

  // Count active (non-cancelled, non-completed) orders per scheduled date for daily capacity warnings.
  const activeCountByDate = useMemo(() => {
    const counts = new Map<string, number>();
    for (const order of orders) {
      if (order.status === "cancelled" || order.status === "completed") continue;
      const dateYmd = getOrderDateYMD(order);
      if (!dateYmd) continue;
      counts.set(dateYmd, (counts.get(dateYmd) ?? 0) + 1);
    }
    return counts;
  }, [orders]);

  const overCapacityDates = useMemo(() => {
    const entries: [string, number, number][] = [];
    for (const [dateYmd, count] of activeCountByDate.entries()) {
      if (dateYmd < todayYmd) continue;
      const cap = getEffectiveOperations(
        operations,
        scheduleRules,
        dateYmd,
      ).maxOrdersPerDay;
      if (cap > 0 && count >= cap) entries.push([dateYmd, count, cap]);
    }
    return entries.sort(([a], [b]) => a.localeCompare(b));
  }, [activeCountByDate, operations, scheduleRules, todayYmd]);

  // Aggregate total dish quantities across matching orders for shopping/prep.
  const shoppingTotals = useMemo(() => {
    const map = new Map<
      string,
      { name: string; priceUnit: string; totalQty: number; orderNums: string[] }
    >();
    for (const order of matchingOrders) {
      const num = getOrderNumber(order);
      for (const item of order.items) {
        const key = `${item.name.trim().toLowerCase()}|${(item.priceUnit || "").trim().toLowerCase()}`;
        const existing = map.get(key);
        if (existing) {
          existing.totalQty += item.quantity;
          if (!existing.orderNums.includes(num)) existing.orderNums.push(num);
        } else {
          map.set(key, {
            name: item.name,
            priceUnit: item.priceUnit || "unit",
            totalQty: item.quantity,
            orderNums: [num],
          });
        }
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  }, [matchingOrders]);

  return (
    <main className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 print:hidden">
        <div className="flex items-start gap-3">
          <div className="p-3 rounded-xl bg-sky-100 text-sky-700 shrink-0">
            <ShoppingBasket className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-semibold text-slate-900">
              Kitchen Prep, Export &amp; Unavailable Dates
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Total up dishes for grocery shopping, print daily delivery sheets,
              export orders to CSV, and block fully booked dates.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print Kitchen Sheet
          </button>
          <button
            type="button"
            disabled={orders.length === 0}
            onClick={() =>
              exportOrdersToCsv(
                orders,
                `local-catering-all-orders-${toYMD(new Date())}.csv`,
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export All Orders CSV
          </button>
        </div>
      </div>

      {/* Date Range Filters */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { value: "upcoming", label: "All Upcoming" },
                { value: "today", label: "Today" },
                { value: "tomorrow", label: "Tomorrow" },
                { value: "weekend", label: "This Weekend" },
                { value: "custom", label: "Custom Range" },
              ] as { value: DatePreset; label: string }[]
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setPreset(opt.value)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium border cursor-pointer ${
                  preset === opt.value
                    ? "bg-sky-600 text-white border-sky-600"
                    : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={includePending}
              onChange={(e) => setIncludePending(e.target.checked)}
              className="rounded border-slate-300"
            />
            Include &ldquo;Not Yet Accepted&rdquo; requests
          </label>
        </div>

        {preset === "custom" && (
          <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
            <label className="inline-flex items-center gap-2">
              <span className="text-slate-600 font-medium">From:</span>
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              />
            </label>
            <label className="inline-flex items-center gap-2">
              <span className="text-slate-600 font-medium">To:</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              />
            </label>
          </div>
        )}
      </section>

      {/* Print Header */}
      <div className="hidden print:block border-b border-slate-300 pb-3">
        <h1 className="text-xl font-bold text-slate-900">
          Local Catering — Kitchen Prep &amp; Delivery Sheet
        </h1>
        <p className="text-xs text-slate-600">
          Range: {rangeBounds.start} to{" "}
          {rangeBounds.end === "9999-12-31" ? "All Upcoming" : rangeBounds.end}{" "}
          • {matchingOrders.length} active orders
        </p>
      </div>

      {/* Daily Capacity Warning Banner */}
      {overCapacityDates.length > 0 && (
        <section className="rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 flex items-start gap-3 print:hidden">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs text-amber-950">
            <p className="font-semibold">
              Daily Capacity Reached (per your Settings / Scheduled Overrides)
            </p>
            <p className="text-amber-800">
              Consider blocking these dates below if your kitchen is full:
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {overCapacityDates.map(([dateYmd, count, cap]) => {
                const isBlocked = blockedDates.some((b) => b.date === dateYmd);
                return (
                  <span
                    key={dateYmd}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-medium ${
                      isBlocked
                        ? "bg-slate-100 text-slate-600 border-slate-300"
                        : "bg-white text-amber-900 border-amber-300"
                    }`}
                  >
                    {dateYmd}: {count}/{cap} orders
                    {isBlocked ? " (Blocked)" : ""}
                  </span>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Shopping / Prep Aggregation */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h3 className="text-base font-semibold text-slate-900 inline-flex items-center gap-2">
          <ShoppingBasket className="w-5 h-5 text-sky-600" />
          Dish Totals for Shopping &amp; Prep ({shoppingTotals.length} dishes
          across {matchingOrders.length} orders)
        </h3>

        {shoppingTotals.length === 0 ? (
          <p className="text-sm text-slate-500">
            No active orders fall in this date range.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4">Dish</th>
                  <th className="py-2.5 px-4 text-center">Total Qty</th>
                  <th className="py-2.5 px-4">Unit</th>
                  <th className="py-2.5 px-4">Order #s</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shoppingTotals.map((row) => (
                  <tr key={`${row.name}-${row.priceUnit}`}>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">
                      {row.name}
                    </td>
                    <td className="py-2.5 px-4 text-center font-bold text-sky-700">
                      {row.totalQty}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 text-xs">
                      {row.priceUnit}
                    </td>
                    <td className="py-2.5 px-4 text-[11px] font-mono text-slate-500">
                      {row.orderNums.map((n) => `#${n}`).join(", ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <RunSheetSection
        matchingOrders={matchingOrders}
        activeCountByDate={activeCountByDate}
      />

      <BlackoutDatesSection />
    </main>
  );
}
