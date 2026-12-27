/**
 * Inline edit form rendered inside a {@link CustomerCard} to update an existing
 * customer's contact details, saved addresses, checkout profiles, and notes.
 */
import { useState, type FormEvent } from "react";
import { Check, X } from "lucide-react";
import type {
  Customer,
  CustomerAddress,
  CustomerProfile,
} from "../../../types/customer";
import { syncPrimaryAddress } from "../../../lib/customerAddresses";
import { CUSTOMER_DIETARY_PREFERENCE_DEFAULTS } from "../../../lib/quickOptions";
import { SPICE_LEVELS } from "../../../lib/spiceAndPrefs";
import DietaryTagsPicker from "../../shared/DietaryTagsPicker";
import AddressRowsEditor from "./AddressRowsEditor";
import ProfilesRowsEditor from "./ProfilesRowsEditor";
import { updateCustomer } from "./customerActions";
import { getCustomerAddresses, makeAddressId } from "./customerUtils";

/** Props for {@link EditCustomerForm}. */
interface EditCustomerFormProps {
  /** Existing customer record whose values seed the form. */
  customer: Customer;
  /** Callback invoked after saving or canceling to close edit mode. */
  onClose: () => void;
}

/**
 * Renders an inline form initialized from `customer` and persists changes via `updateCustomer`.
 * Keeps top-level contact info, primary address, and the default checkout profile synchronized
 * live in the form so what the admin sees always matches what is written to Firestore.
 */
export default function EditCustomerForm({
  customer,
  onClose,
}: EditCustomerFormProps) {
  const [editName, setEditName] = useState(customer.name);
  const [editPhone, setEditPhone] = useState(customer.phone);
  const [editEmail, setEditEmail] = useState(customer.email || "");
  const [editAddresses, setEditAddresses] = useState<CustomerAddress[]>(() => {
    const existing = getCustomerAddresses(customer);
    // Ensure at least one editable row is visible even if the customer has no saved addresses.
    return existing.length > 0
      ? existing
      : [{ id: makeAddressId(), label: "Home", address: "" }];
  });
  const [editProfiles, setEditProfiles] = useState<CustomerProfile[]>(() =>
    customer.profiles && customer.profiles.length > 0
      ? customer.profiles.map((p) => ({ ...p }))
      : [
          {
            id: "default",
            label: "Default (Account)",
            name: customer.name,
            email: customer.email || "",
            phone: customer.phone,
            address: customer.address || "",
            isDefault: true,
          },
        ],
  );
  const [editNotes, setEditNotes] = useState(customer.notes || "");
  const [editDietaryStr, setEditDietaryStr] = useState(
    () => (customer.preferredDietaryTags || []).join(", "),
  );
  const [editSpiceLevel, setEditSpiceLevel] = useState(
    () => customer.preferredSpiceLevel || "",
  );

  // Keep the active default profile aligned when top-level contact inputs change.
  const syncDefaultProfileField = (
    field: "name" | "phone" | "email" | "address",
    value: string,
  ) => {
    setEditProfiles((prev) => {
      if (prev.length === 0) return prev;
      const defaultIdx = prev.findIndex((p) => p.isDefault);
      const targetIdx = defaultIdx >= 0 ? defaultIdx : 0;
      return prev.map((p, idx) =>
        idx === targetIdx ? { ...p, [field]: value } : p,
      );
    });
  };

  // Mirror edits or promotions of the default profile back to top-level fields and primary address.
  const handleProfilesChange = (nextProfiles: CustomerProfile[]) => {
    setEditProfiles(nextProfiles);
    const nextDefault =
      nextProfiles.find((p) => p.isDefault) || nextProfiles[0] || null;
    if (!nextDefault) return;

    const prevDefault =
      editProfiles.find((p) => p.isDefault) || editProfiles[0] || null;
    const defaultSwitched = prevDefault?.id !== nextDefault.id;

    if (defaultSwitched || nextDefault.name !== prevDefault?.name) {
      setEditName(nextDefault.name);
    }
    if (defaultSwitched || nextDefault.phone !== prevDefault?.phone) {
      setEditPhone(nextDefault.phone);
    }
    if (defaultSwitched || (nextDefault.email || "") !== (prevDefault?.email || "")) {
      setEditEmail(nextDefault.email || "");
    }
    if (
      defaultSwitched ||
      nextDefault.address !== prevDefault?.address
    ) {
      setEditAddresses((prev) =>
        syncPrimaryAddress(prev, nextDefault.address, nextDefault.label),
      );
    }
  };

  const handleAddressesChange = (nextAddresses: CustomerAddress[]) => {
    setEditAddresses(nextAddresses);
    syncDefaultProfileField("address", nextAddresses[0]?.address || "");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editName.trim() || !editPhone.trim()) return;

    const cleanDietaryTags = editDietaryStr
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const saved = await updateCustomer(
      customer.id,
      {
        name: editName,
        phone: editPhone,
        email: editEmail,
        addresses: editAddresses,
        profiles: editProfiles,
        preferredDietaryTags: cleanDietaryTags,
        preferredSpiceLevel: editSpiceLevel,
        notes: editNotes,
      },
      customer.profiles,
    );
    if (saved) onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {/* Contact info fields */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Full Name
          </label>
          <input
            type="text"
            required
            value={editName}
            onChange={(e) => {
              setEditName(e.target.value);
              syncDefaultProfileField("name", e.target.value);
            }}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Phone Number
          </label>
          <input
            type="tel"
            required
            value={editPhone}
            onChange={(e) => {
              setEditPhone(e.target.value);
              syncDefaultProfileField("phone", e.target.value);
            }}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Email
          </label>
          <input
            type="email"
            value={editEmail}
            onChange={(e) => {
              setEditEmail(e.target.value);
              syncDefaultProfileField("email", e.target.value);
            }}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Compact saved addresses editor */}
      <AddressRowsEditor
        title="Addresses"
        addButtonLabel="Add Address"
        addresses={editAddresses}
        onChange={handleAddressesChange}
        compact
        wrapperClassName="rounded-lg border border-slate-200 bg-white p-3 space-y-2"
      />

      {/* Full saved checkout profiles editor */}
      <ProfilesRowsEditor
        profiles={editProfiles}
        defaultName={editName}
        defaultEmail={editEmail}
        defaultPhone={editPhone}
        onChange={handleProfilesChange}
      />

      {/* Saved Food & Spice Preferences */}
      <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-3">
        <div>
          <p className="text-xs font-semibold text-slate-700">
            Saved Food &amp; Spice Preferences (Optional)
          </p>
          <p className="text-[11px] text-slate-500">
            Auto-fills when creating phone orders for this customer and syncs
            with their online profile.
          </p>
        </div>

        <DietaryTagsPicker
          label="Preferred Dietary Tags"
          value={editDietaryStr}
          onChange={setEditDietaryStr}
          defaultOptions={CUSTOMER_DIETARY_PREFERENCE_DEFAULTS}
          optionsKey="dietaryTags"
          placeholder="e.g., Vegan, Gluten-Free, Low Sugar"
          accent="emerald"
        />

        <div className="space-y-1.5">
          <label className="block text-[11px] font-medium text-slate-600">
            Preferred Spice Level{" "}
            <span className="text-slate-400 font-normal">
              (leave on Menu Default if not requested)
            </span>
          </label>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setEditSpiceLevel("")}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium border cursor-pointer transition-colors ${
                editSpiceLevel === ""
                  ? "bg-slate-800 text-white border-slate-800"
                  : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"
              }`}
            >
              Menu Default
            </button>
            {SPICE_LEVELS.map((lvl) => (
              <button
                key={lvl.label}
                type="button"
                onClick={() => setEditSpiceLevel(lvl.label)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium border cursor-pointer transition-colors ${
                  editSpiceLevel === lvl.label
                    ? "bg-amber-600 text-white border-amber-600"
                    : "bg-white text-slate-700 border-slate-300 hover:bg-amber-50 hover:border-amber-300"
                }`}
              >
                {lvl.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div>
        <label className="block text-[11px] font-medium text-slate-600 mb-1">
          Notes
        </label>
        <input
          type="text"
          value={editNotes}
          onChange={(e) => setEditNotes(e.target.value)}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Read-only Auth UID indicator for transparency */}
      {customer.uid && (
        <p className="text-[11px] text-slate-500">
          Linked Account ID (read-only): <code>{customer.uid}</code>
        </p>
      )}

      {/* Save and cancel actions */}
      <div className="flex items-center gap-2">
        <button
          type="submit"
          className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 cursor-pointer"
        >
          <Check className="w-3.5 h-3.5" />
          Save Changes
        </button>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          Cancel
        </button>
      </div>
    </form>
  );
}
