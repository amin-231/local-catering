/**
 * List item component representing a single customer in the CustomersAdmin list.
 * Switches between read-only summary view (with expandable linked orders) and inline edit mode.
 */
import {
  ChevronDown,
  ChevronUp,
  ClipboardList,
  ExternalLink,
  Flame,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Trash2,
  UserCheck,
} from "lucide-react";
import type { Customer } from "../../../types/customer";
import type { Order } from "../../../types/order";
import CustomerOrdersList from "./CustomerOrdersList";
import EditCustomerForm from "./EditCustomerForm";
import { deleteCustomer } from "./customerActions";
import {
  getCustomerAddresses,
  getGoogleMapsSearchUrl,
} from "./customerUtils";

/** Props for {@link CustomerCard}. */
interface CustomerCardProps {
  /** Customer record to display or edit. */
  customer: Customer;
  /** Pre-sorted orders linked to this customer. */
  customerOrders: Order[];
  /** Whether this card is currently showing the inline edit form. */
  isEditing: boolean;
  /** Whether the linked orders accordion is expanded. */
  isExpanded: boolean;
  /** Whether this card is highlighted from clicking a customer link on an order. */
  isFocused?: boolean;
  /** Callback to enter inline edit mode. */
  onStartEdit: () => void;
  /** Callback to exit inline edit mode. */
  onCancelEdit: () => void;
  /** Callback to toggle visibility of the linked orders list. */
  onToggleExpand: () => void;
  /** Opens the Orders page focused on the clicked order number. */
  onViewOrder?: (orderNumber: string) => void;
}

/**
 * Displays a customer's account link badge, contact info, saved addresses, notes,
 * action buttons, and optional expandable order history. Renders {@link EditCustomerForm}
 * when `isEditing` is true.
 */
export default function CustomerCard({
  customer,
  customerOrders,
  isEditing,
  isExpanded,
  isFocused = false,
  onStartEdit,
  onCancelEdit,
  onToggleExpand,
  onViewOrder,
}: CustomerCardProps) {
  if (isEditing) {
    return (
      <li className="p-5 bg-blue-50/40">
        <EditCustomerForm customer={customer} onClose={onCancelEdit} />
      </li>
    );
  }

  // Normalize legacy single-address records and multi-address arrays into one list.
  const customerAddresses = getCustomerAddresses(customer);

  return (
    <li className={`p-5 space-y-3 ${isFocused ? "bg-blue-50/40 ring-2 ring-inset ring-blue-300" : ""}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          {/* Header: name, linked-account badge, and expandable order count pill */}
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-semibold text-slate-900">{customer.name}</p>
            {customer.uid && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 px-2 py-0.5 text-[11px] font-medium">
                <UserCheck className="w-3 h-3" />
                Linked Account
              </span>
            )}
            <button
              type="button"
              onClick={onToggleExpand}
              className="inline-flex items-center gap-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-0.5 text-xs font-medium cursor-pointer transition-colors"
            >
              <ClipboardList className="w-3 h-3" />
              {customerOrders.length}{" "}
              {customerOrders.length === 1 ? "Order" : "Orders"}
              {customerOrders.length > 0 &&
                (isExpanded ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                ))}
            </button>
          </div>

          {/* Contact details */}
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1">
              <Phone className="w-3.5 h-3.5 text-slate-400" />
              {customer.phone || "No phone yet"}
            </span>
            {customer.email && (
              <span className="inline-flex items-center gap-1">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                {customer.email}
              </span>
            )}
          </div>

          {/* Saved addresses with external Google Maps links */}
          {customerAddresses.length > 0 && (
            <div className="space-y-1">
              {customerAddresses.map((addr) => (
                <div
                  key={addr.id}
                  className="text-xs text-slate-600 flex items-center flex-wrap gap-1.5"
                >
                  <MapPin className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                  <a
                    href={getGoogleMapsSearchUrl(addr.address)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline text-slate-700 hover:text-blue-700 inline-flex items-center gap-1"
                    title="Open in Google Maps"
                  >
                    <span className="font-medium text-slate-900">
                      {addr.label}:
                    </span>
                    <span>{addr.address}</span>
                    <ExternalLink className="w-3 h-3 text-blue-500" />
                  </a>
                </div>
              ))}
            </div>
          )}

          {/* Saved checkout profiles summary (if customer has extra presets) */}
          {customer.profiles && customer.profiles.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {customer.profiles.map((prof) => (
                <span
                  key={prof.id}
                  className={`text-[11px] border px-2 py-0.5 rounded-full ${
                    prof.isDefault
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-slate-50 text-slate-600 border-slate-200"
                  }`}
                  title={`${prof.name}${prof.phone ? ` | ${prof.phone}` : ""}${prof.address ? ` | ${prof.address}` : ""}`}
                >
                  {prof.label}
                  {prof.isDefault ? " (Default)" : ""}
                </span>
              ))}
            </div>
          )}

          {((customer.preferredDietaryTags &&
            customer.preferredDietaryTags.length > 0) ||
            customer.preferredSpiceLevel) && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {(customer.preferredDietaryTags || []).map((tag) => (
                <span
                  key={tag}
                  className="text-[11px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full"
                  title="Saved customer dietary preference"
                >
                  Prefers: {tag}
                </span>
              ))}
              {customer.preferredSpiceLevel && (
                <span
                  className="inline-flex items-center gap-1 text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full"
                  title="Saved customer spice preference"
                >
                  <Flame className="w-3 h-3" />
                  Spice: {customer.preferredSpiceLevel}
                </span>
              )}
            </div>
          )}

          {customer.notes && (
            <p className="text-sm text-slate-500 pt-0.5">{customer.notes}</p>
          )}
        </div>

        {/* Edit and delete controls */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={onStartEdit}
            className="p-2 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-slate-100 cursor-pointer"
            title="Edit customer"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            onClick={() => deleteCustomer(customer, customerOrders.length)}
            className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
            title="Delete customer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Expandable linked order history */}
      {isExpanded && customerOrders.length > 0 && (
        <CustomerOrdersList orders={customerOrders} onViewOrder={onViewOrder} />
      )}
    </li>
  );
}
