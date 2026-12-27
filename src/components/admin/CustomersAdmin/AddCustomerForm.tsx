/**
 * Form for creating a new customer record in Firestore.
 * Supports contact details, one or more saved addresses, and internal notes.
 */
import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import type { CustomerAddress } from "../../../types/customer";
import AddressRowsEditor from "./AddressRowsEditor";
import { addCustomer } from "./customerActions";
import { makeAddressId } from "./customerUtils";

/**
 * Renders the "Add New Customer" form and resets all fields after successful submission.
 */
export default function AddCustomerForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [addresses, setAddresses] = useState<CustomerAddress[]>(() => [
    // Start with a single blank "Home" row so the form always has an editable address slot.
    { id: makeAddressId(), label: "Home", address: "" },
  ]);
  const [notes, setNotes] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    // Guard against whitespace-only submissions that bypass HTML required attributes.
    if (!name.trim() || !phone.trim()) return;

    const saved = await addCustomer({ name, phone, email, addresses, notes });
    if (!saved) return;

    // Reset form state back to defaults, including a fresh address row ID.
    setName("");
    setPhone("");
    setEmail("");
    setAddresses([{ id: makeAddressId(), label: "Home", address: "" }]);
    setNotes("");
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4"
    >
      <h3 className="text-base font-semibold">Add New Customer</h3>

      {/* Primary contact fields */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Full Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Phone Number *
          </label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone number"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Email (Optional, auto-links account)
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="customer@email.com"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Saved address list editor */}
      <AddressRowsEditor
        title="Saved Addresses (Optional)"
        addButtonLabel="Add Another Address"
        addresses={addresses}
        onChange={setAddresses}
        requireAtLeastOneToRemove
      />

      {/* Freeform internal notes */}
      <div>
        <label className="block text-xs font-medium text-slate-600 mb-1">
          Notes (Optional)
        </label>
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g., prefers mild spice, nut allergy, regular corporate orders"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <button
        type="submit"
        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        Add Customer
      </button>
    </form>
  );
}
