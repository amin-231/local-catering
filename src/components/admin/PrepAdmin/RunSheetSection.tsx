/**
 * @fileoverview Printable delivery & pick-up run sheet displaying each active
 * order's schedule, contact info, map link, items, tags, spice, and notes.
 */
import {
  AlertTriangle,
  ClipboardList,
  ExternalLink,
  MapPin,
  Store,
  Truck,
} from "lucide-react";
import { getGoogleMapsSearchUrl } from "../../../lib/customerAddresses";
import { formatDateTime } from "../../../lib/dateUtils";
import { getOrderNumber, getOrderTotals } from "../../../lib/orderMeta";
import { getEffectiveOperations } from "../../../lib/scheduleOverrides";
import { useSiteSettings } from "../../../lib/siteSettings";
import type { Order } from "../../../types/order";
import { getOrderDateYMD } from "./prepUtils";

interface RunSheetSectionProps {
  matchingOrders: Order[];
  activeCountByDate: Map<string, number>;
}

/** Renders the printable delivery and pick-up schedule for the selected date range. */
export default function RunSheetSection({
  matchingOrders,
  activeCountByDate,
}: RunSheetSectionProps) {
  const { operations, scheduleRules } = useSiteSettings();

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
      <h3 className="text-base font-semibold text-slate-900 inline-flex items-center gap-2">
        <ClipboardList className="w-5 h-5 text-emerald-600" />
        Delivery &amp; Pick-up Run Sheet ({matchingOrders.length})
      </h3>

      {matchingOrders.length === 0 ? (
        <p className="text-sm text-slate-500">
          No deliveries or pick-ups scheduled in this range.
        </p>
      ) : (
        <ul className="divide-y divide-slate-200">
          {matchingOrders.map((order) => {
            const { remainingBalance } = getOrderTotals(order);
            const isDelivery = order.fulfillmentType === "delivery";
            const orderDateYmd = getOrderDateYMD(order);
            const dayCount = activeCountByDate.get(orderDateYmd) ?? 0;
            const dayCap = getEffectiveOperations(
              operations,
              scheduleRules,
              orderDateYmd,
            ).maxOrdersPerDay;
            const atCapacity = dayCap > 0 && dayCount >= dayCap;
            return (
              <li key={order.id} className="py-3.5 space-y-1.5 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                      #{getOrderNumber(order)}
                    </span>
                    <span className="font-semibold text-slate-900">
                      {order.customerName}
                    </span>
                    <span className="text-xs text-slate-500">
                      {order.customerPhone}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border ${
                        isDelivery
                          ? "bg-blue-50 text-blue-700 border-blue-200"
                          : "bg-slate-100 text-slate-700 border-slate-200"
                      }`}
                    >
                      {isDelivery ? (
                        <Truck className="w-3 h-3" />
                      ) : (
                        <Store className="w-3 h-3" />
                      )}
                      {isDelivery ? "Delivery" : "Pick-up"}
                    </span>
                    {atCapacity && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                        <AlertTriangle className="w-3 h-3" />
                        Busy Day ({dayCount} orders)
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-right">
                    <p className="font-semibold text-slate-900">
                      {formatDateTime(order.deliveryDateTime || order.eventDate)}
                    </p>
                    <p
                      className={
                        remainingBalance > 0
                          ? "text-red-600 font-semibold"
                          : "text-emerald-700"
                      }
                    >
                      Balance: ${remainingBalance.toFixed(2)}
                    </p>
                  </div>
                </div>

                {isDelivery && order.deliveryAddress && (
                  <div className="flex items-center gap-1.5 text-xs text-slate-600">
                    <MapPin className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                    <a
                      href={getGoogleMapsSearchUrl(order.deliveryAddress)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline inline-flex items-center gap-1"
                    >
                      {order.deliveryAddress}
                      <ExternalLink className="w-3 h-3 print:hidden" />
                    </a>
                  </div>
                )}

                <p className="text-xs text-slate-700">
                  {order.items
                    .map((i) => {
                      const extras = [
                        ...(i.selectedOptionalTags || []),
                        i.spiceLevel ? `Spice: ${i.spiceLevel}` : "",
                      ].filter(Boolean);
                      return extras.length > 0
                        ? `${i.name} × ${i.quantity} (${extras.join(", ")})`
                        : `${i.name} × ${i.quantity}`;
                    })
                    .join(" • ")}
                </p>
                {order.spiceLevel && (
                  <p className="text-[11px] text-orange-800 bg-orange-50 border border-orange-200 rounded px-2 py-0.5 inline-block mr-2">
                    Order Spice: {order.spiceLevel}
                  </p>
                )}
                {order.notes && (
                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1 inline-block">
                    Note: {order.notes}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
