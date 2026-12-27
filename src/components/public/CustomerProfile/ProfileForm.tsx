/**
 * @fileoverview Reusable form for adding a new saved name/venue/address or
 * editing an existing customer profile preset.
 */
import { useState, type FormEvent } from "react";
import { Check, MapPin, X } from "lucide-react";
import type { ProfileFormInput } from "./profileActions";

/** Props for {@link ProfileForm}. */
interface ProfileFormProps {
  /** Heading displayed at the top of the form. */
  title: string;
  /** Label shown on the submit button. */
  submitLabel: string;
  /** Initial values (empty defaults when creating a new profile). */
  initialValues: ProfileFormInput;
  /** Hides/locks the "Set as default" toggle when already editing the default profile. */
  hideDefaultToggle?: boolean;
  /** Async submit callback; returns after Firestore update completes. */
  onSubmit: (input: ProfileFormInput) => Promise<void>;
  /** Cancels adding or editing without saving. */
  onCancel: () => void;
}

/**
 * Controlled form collecting profile label, contact name, phone, email,
 * street/venue address, and default status.
 */
export default function ProfileForm({
  title,
  submitLabel,
  initialValues,
  hideDefaultToggle = false,
  onSubmit,
  onCancel,
}: ProfileFormProps) {
  const [label, setLabel] = useState(initialValues.label);
  const [name, setName] = useState(initialValues.name);
  const [phone, setPhone] = useState(initialValues.phone);
  const [email, setEmail] = useState(initialValues.email);
  const [address, setAddress] = useState(initialValues.address);
  const [isDefault, setIsDefault] = useState(initialValues.isDefault);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      alert("Please enter a contact name and phone number.");
      return;
    }

    setSaving(true);
    try {
      await onSubmit({ label, name, email, phone, address, isDefault });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Label / Description *
          </label>
          <input
            type="text"
            required
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g., Home, Downtown Office, Event Venue"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Name for Order / Invoice *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name or business name"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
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
            placeholder="Contact phone number"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Email Address
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Optional email for this profile"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Street / Venue Address
          </label>
          <div className="relative">
            <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street address, suite/hall, city, state, ZIP"
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {!hideDefaultToggle && (
        <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={isDefault}
            onChange={(e) => setIsDefault(e.target.checked)}
            className="rounded border-slate-300"
          />
          <span>Set as my default contact profile</span>
        </label>
      )}

      <div className="flex items-center gap-2 pt-1">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
        >
          <Check className="w-3.5 h-3.5" />
          {saving ? "Saving..." : submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          Cancel
        </button>
      </div>
    </form>
  );
}
