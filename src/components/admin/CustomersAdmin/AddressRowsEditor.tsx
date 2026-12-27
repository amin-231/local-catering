/**
 * Reusable dynamic row editor for managing a list of labeled customer addresses,
 * with inline Google Maps verification links.
 */
import { ExternalLink, Plus, X } from "lucide-react";
import type { CustomerAddress } from "../../../types/customer";
import { getGoogleMapsSearchUrl, makeAddressId } from "./customerUtils";

/** Props for {@link AddressRowsEditor}. */
interface AddressRowsEditorProps {
  /** Section heading displayed above the address rows. */
  title: string;
  /** Text for the button that appends a new blank address row. */
  addButtonLabel: string;
  /** Controlled list of customer address entries. */
  addresses: CustomerAddress[];
  /** Callback invoked with the updated address array on add, edit, or remove. */
  onChange: (next: CustomerAddress[]) => void;
  /** When true, hides the remove button if only one row remains. */
  requireAtLeastOneToRemove?: boolean;
  /** Uses tighter padding and smaller text for inline edit forms. */
  compact?: boolean;
  /** Optional Tailwind class override for the outer container. */
  wrapperClassName?: string;
}

/**
 * Controlled editor allowing admins to add, edit, verify on Google Maps, and remove
 * labeled customer address rows.
 */
export default function AddressRowsEditor({
  title,
  addButtonLabel,
  addresses,
  onChange,
  requireAtLeastOneToRemove = false,
  compact = false,
  wrapperClassName = "rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2.5",
}: AddressRowsEditorProps) {
  const handleAdd = () => {
    // Additional rows default to "Venue" since the initial row is typically "Home".
    onChange([...addresses, { id: makeAddressId(), label: "Venue", address: "" }]);
  };

  const handleUpdate = (
    index: number,
    field: "label" | "address",
    value: string,
  ) => {
    onChange(
      addresses.map((row, i) => (i === index ? { ...row, [field]: value } : row)),
    );
  };

  const handleRemove = (index: number) => {
    onChange(addresses.filter((_, i) => i !== index));
  };

  const inputSizeClass = compact ? "py-1 text-xs" : "py-1.5 text-sm";

  return (
    <div className={wrapperClassName}>
      {/* Section header with add action */}
      <div className="flex items-center justify-between">
        <span
          className={
            compact
              ? "text-xs font-medium text-slate-700"
              : "text-xs font-semibold text-slate-700 uppercase tracking-wide"
          }
        >
          {title}
        </span>
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          {addButtonLabel}
        </button>
      </div>

      {/* Editable address rows */}
      {addresses.map((row, idx) => (
        <div key={row.id} className="flex items-center gap-2">
          <input
            type="text"
            value={row.label}
            onChange={(e) => handleUpdate(idx, "label", e.target.value)}
            placeholder={compact ? "Label" : "Label (e.g., Home, Venue)"}
            className={`${compact ? "w-1/4 sm:w-32" : "w-1/4 sm:w-36"} rounded-md border border-slate-300 bg-white px-2.5 ${inputSizeClass} focus:outline-none focus:ring-2 focus:ring-blue-500`}
          />
          <input
            type="text"
            value={row.address}
            onChange={(e) => handleUpdate(idx, "address", e.target.value)}
            placeholder={
              compact ? "Full address" : "Street address, city, state, ZIP"
            }
            className={`flex-1 rounded-md border border-slate-300 bg-white px-2.5 ${inputSizeClass} focus:outline-none focus:ring-2 focus:ring-blue-500`}
          />
          {/* Show Maps link only when an address string has been entered */}
          {row.address.trim() && (
            <a
              href={getGoogleMapsSearchUrl(row.address.trim())}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 ${compact ? "px-2 py-1" : "px-2.5 py-1.5"} text-xs font-medium text-blue-700 hover:bg-blue-100 shrink-0`}
              title="Verify this address in Google Maps"
            >
              <ExternalLink className={compact ? "w-3 h-3" : "w-3.5 h-3.5"} />
              Maps
            </a>
          )}
          {/* Respect requireAtLeastOneToRemove so forms like AddCustomer keep one row */}
          {(!requireAtLeastOneToRemove || addresses.length > 1) && (
            <button
              type="button"
              onClick={() => handleRemove(idx)}
              className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
              title="Remove address"
            >
              <X className={compact ? "w-3.5 h-3.5" : "w-4 h-4"} />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
