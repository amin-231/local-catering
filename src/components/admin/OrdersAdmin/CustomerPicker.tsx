/**
 * @file Searchable dropdown input for selecting an existing customer by name,
 * phone number, or email address.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import type { Customer } from "../../../types/customer";

interface CustomerPickerProps {
  customers: Customer[];
  selectedCustomerId: string;
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  onSelectCustomer: (customerId: string, label: string) => void;
  onClearCustomer: () => void;
}

/**
 * Controlled combobox for picking a customer when creating an order.
 *
 * Editing the search input while a customer is selected clears the selection
 * so the displayed label never drifts out of sync with `selectedCustomerId`.
 *
 * @param props.customers - Full customer list to filter client-side.
 * @param props.selectedCustomerId - Currently selected customer ID, or empty string.
 * @param props.searchQuery - Controlled text shown in the search input.
 * @param props.onSearchQueryChange - Updates the search query string.
 * @param props.onSelectCustomer - Fires with `(customerId, displayLabel)` on pick.
 * @param props.onClearCustomer - Clears the selected customer ID.
 */
export default function CustomerPicker({
  customers,
  selectedCustomerId,
  searchQuery,
  onSearchQueryChange,
  onSelectCustomer,
  onClearCustomer,
}: CustomerPickerProps) {
  const [showDropdown, setShowDropdown] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close the dropdown on outside click or Escape key only while it is open.
  useEffect(() => {
    if (!showDropdown) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setShowDropdown(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [showDropdown]);

  const matchingCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.email && c.email.toLowerCase().includes(q)),
    );
  }, [customers, searchQuery]);

  return (
    <div ref={containerRef} className="relative">
      <label className="block text-xs font-medium text-slate-600 mb-1">
        Customer (Search name or phone)
      </label>
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input
          type="text"
          value={searchQuery}
          onFocus={() => setShowDropdown(true)}
          onChange={(e) => {
            onSearchQueryChange(e.target.value);
            setShowDropdown(true);
            // Clear stale selection as soon as the user modifies the search text.
            if (selectedCustomerId) {
              onClearCustomer();
            }
          }}
          placeholder={
            customers.length === 0
              ? "Add a customer first"
              : "Type to search customers..."
          }
          disabled={customers.length === 0}
          className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-8 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-slate-100"
        />
        {(searchQuery || selectedCustomerId) && (
          <button
            type="button"
            onClick={() => {
              onSearchQueryChange("");
              onClearCustomer();
              setShowDropdown(false);
            }}
            className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
            title="Clear selected customer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {showDropdown && customers.length > 0 && (
        <div className="absolute z-30 mt-1 w-full max-h-56 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg divide-y divide-slate-100">
          {matchingCustomers.length === 0 ? (
            <p className="px-3 py-2.5 text-xs text-slate-500">
              No matching customers found.
            </p>
          ) : (
            matchingCustomers.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  onSelectCustomer(c.id, `${c.name} (${c.phone})`);
                  setShowDropdown(false);
                }}
                className="w-full text-left px-3 py-2 text-sm hover:bg-emerald-50 flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="font-medium text-slate-900">{c.name}</span>
                <span className="text-xs text-slate-500">{c.phone}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
