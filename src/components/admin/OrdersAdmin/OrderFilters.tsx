/**
 * @file Status filter tabs (with live per-status counts) and text search bar
 * for narrowing the displayed orders list.
 */
import { Search } from "lucide-react";
import type { OrderStatus } from "../../../types/order";
import { STATUS_OPTIONS } from "./orderUtils";

interface OrderFiltersProps {
  activeTab: "all" | OrderStatus;
  onTabChange: (tab: "all" | OrderStatus) => void;
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  getCount: (status: "all" | OrderStatus) => number;
}

/**
 * Renders status filter pills and a search input matching customer, phone, address, or dish.
 *
 * @param props.activeTab - Currently selected status filter, or `"all"`.
 * @param props.onTabChange - Updates the active status filter tab.
 * @param props.searchQuery - Controlled text query for filtering orders.
 * @param props.onSearchQueryChange - Updates the search query string.
 * @param props.getCount - Returns the number of orders matching a given status tab.
 */
export default function OrderFilters({
  activeTab,
  onTabChange,
  searchQuery,
  onSearchQueryChange,
  getCount,
}: OrderFiltersProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => onTabChange("all")}
          className={`rounded-full px-3.5 py-1.5 text-xs font-medium border cursor-pointer transition-colors ${
            activeTab === "all"
              ? "bg-slate-900 text-white border-slate-900"
              : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
          }`}
        >
          All ({getCount("all")})
        </button>

        {STATUS_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => onTabChange(opt.value)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium border cursor-pointer transition-colors ${
              activeTab === opt.value
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
            }`}
          >
            {opt.label} ({getCount(opt.value)})
          </button>
        ))}
      </div>

      <div className="relative w-full sm:w-80 shrink-0">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchQueryChange(e.target.value)}
          placeholder="Search order #, customer, phone, dish..."
          className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>
    </div>
  );
}
