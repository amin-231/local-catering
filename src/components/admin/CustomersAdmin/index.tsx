/**
 * Main CustomersAdmin view combining customer creation, real-time search,
 * inline editing, and expandable linked order history.
 */
import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import type { Order } from "../../../types/order";
import AddCustomerForm from "./AddCustomerForm";
import CustomerCard from "./CustomerCard";
import { getCustomerAddresses, sortCustomerOrders } from "./customerUtils";
import { useCustomersData } from "./useCustomersData";

interface CustomersAdminProps {
  /** Optional customer doc ID or Auth UID jumped to from an Order card. */
  focusedCustomerId?: string | null;
  /** Clears the focused-customer filter to return to the full list. */
  onClearFocusedCustomer?: () => void;
  /** Opens the Orders page focused on the given order number. */
  onViewOrder?: (orderNumber: string) => void;
}

/**
 * Admin page for viewing, searching, creating, editing, and deleting customers
 * along with their linked orders.
 */
export default function CustomersAdmin({
  focusedCustomerId = null,
  onClearFocusedCustomer,
  onViewOrder,
}: CustomersAdminProps) {
  const { customers, orders } = useCustomersData();
  const [searchQuery, setSearchQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expandedCustomerIds, setExpandedCustomerIds] = useState<
    Record<string, boolean>
  >({});

  // Group orders by customer document ID (matching either doc ID or linked Auth UID) and sort each list.
  const ordersByCustomerId = useMemo(() => {
    const map: Record<string, Order[]> = {};
    for (const customer of customers) {
      const matched = orders.filter(
        (order) =>
          order.customerId === customer.id ||
          (customer.uid && order.customerId === customer.uid),
      );
      map[customer.id] = sortCustomerOrders(matched);
    }
    return map;
  }, [customers, orders]);

  const toggleOrdersExpanded = (customerId: string) => {
    setExpandedCustomerIds((prev) => ({
      ...prev,
      [customerId]: !prev[customerId],
    }));
  };

  // Filter customers either by the linked order shortcut or by search query across contact/profile fields.
  const filteredCustomers = customers.filter((c) => {
    if (focusedCustomerId) {
      return c.id === focusedCustomerId || c.uid === focusedCustomerId;
    }
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const addrMatch = getCustomerAddresses(c).some(
      (a) =>
        a.address.toLowerCase().includes(q) ||
        a.label.toLowerCase().includes(q),
    );
    const profileMatch = (c.profiles || []).some(
      (p) =>
        p.label.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        (p.email && p.email.toLowerCase().includes(q)),
    );
    return (
      c.name.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      (c.email && c.email.toLowerCase().includes(q)) ||
      addrMatch ||
      profileMatch
    );
  });

  return (
    <main className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      {/* Page header */}
      <div>
        <h2 className="text-2xl font-semibold text-slate-900">
          Current Customers
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Customers who sign up online are added automatically. Any customer you
          add manually links to their account when they sign up with the same
          email.
        </p>
      </div>

      {/* Create customer form */}
      <AddCustomerForm />

      {/* Searchable saved customers list */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-lg font-semibold">
            Saved Customers ({filteredCustomers.length})
          </h3>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                if (focusedCustomerId) onClearFocusedCustomer?.();
                setSearchQuery(e.target.value);
              }}
              placeholder="Search name, phone, email, address..."
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {focusedCustomerId && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs text-blue-900">
            <span>
              {filteredCustomers.length > 0
                ? `Showing linked customer "${filteredCustomers[0].name}" from order.`
                : "The customer linked to this order could not be found (it may have been deleted)."}
            </span>
            <button
              type="button"
              onClick={() => onClearFocusedCustomer?.()}
              className="inline-flex items-center gap-1 rounded-md border border-blue-300 bg-white px-2.5 py-1 font-medium text-blue-700 hover:bg-blue-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Show All Customers
            </button>
          </div>
        )}

        {filteredCustomers.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500 text-sm">
            {customers.length === 0
              ? "No customers saved yet. Add your first customer above."
              : "No customers match your search."}
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
            <ul className="divide-y divide-slate-100">
              {filteredCustomers.map((customer) => (
                <CustomerCard
                  key={customer.id}
                  customer={customer}
                  customerOrders={ordersByCustomerId[customer.id] || []}
                  isEditing={editingId === customer.id}
                  isFocused={Boolean(
                    focusedCustomerId &&
                      (customer.id === focusedCustomerId ||
                        customer.uid === focusedCustomerId),
                  )}
                  isExpanded={
                    Boolean(expandedCustomerIds[customer.id]) ||
                    Boolean(
                      focusedCustomerId &&
                        (customer.id === focusedCustomerId ||
                          customer.uid === focusedCustomerId),
                    )
                  }
                  onStartEdit={() => setEditingId(customer.id)}
                  onCancelEdit={() => setEditingId(null)}
                  onToggleExpand={() => toggleOrdersExpanded(customer.id)}
                  onViewOrder={onViewOrder}
                />
              ))}
            </ul>
          </div>
        )}
      </section>
    </main>
  );
}
