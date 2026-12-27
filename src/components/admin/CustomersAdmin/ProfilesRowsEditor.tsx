/**
 * @fileoverview Reusable admin editor for managing all saved checkout profiles
 * (names, contact info, venues, and addresses) on a customer record.
 */
import { ExternalLink, Plus, Star, Trash2 } from "lucide-react";
import type { CustomerProfile } from "../../../types/customer";
import { getGoogleMapsSearchUrl } from "./customerUtils";

/** Props for {@link ProfilesRowsEditor}. */
interface ProfilesRowsEditorProps {
  profiles: CustomerProfile[];
  defaultName: string;
  defaultEmail: string;
  defaultPhone: string;
  onChange: (next: CustomerProfile[]) => void;
}

/**
 * Allows admins to view, add, edit, promote to default, and delete a customer's
 * saved checkout profiles (names, venues, phones, emails, and addresses).
 */
export default function ProfilesRowsEditor({
  profiles,
  defaultName,
  defaultEmail,
  defaultPhone,
  onChange,
}: ProfilesRowsEditorProps) {
  const handleAdd = () => {
    onChange([
      ...profiles,
      {
        id: `prof_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        label: "Venue",
        name: defaultName,
        email: defaultEmail,
        phone: defaultPhone,
        address: "",
        isDefault: profiles.length === 0,
      },
    ]);
  };

  const handleUpdate = (
    index: number,
    field: "label" | "name" | "phone" | "email" | "address",
    value: string,
  ) => {
    onChange(
      profiles.map((row, i) => (i === index ? { ...row, [field]: value } : row)),
    );
  };

  const handleSetDefault = (index: number) => {
    onChange(
      profiles.map((row, i) => ({ ...row, isDefault: i === index })),
    );
  };

  const handleRemove = (index: number) => {
    const target = profiles[index];
    if (target?.isDefault) {
      alert("Promote another profile to Default before deleting this one.");
      return;
    }
    onChange(profiles.filter((_, i) => i !== index));
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-700">
          Saved Checkout Profiles (Names, Venues & Addresses)
        </span>
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Profile
        </button>
      </div>

      {profiles.length === 0 ? (
        <p className="text-xs text-slate-500">
          No checkout profiles yet. A default profile will be created from the
          customer&apos;s main details when you save.
        </p>
      ) : (
        <div className="space-y-2">
          {profiles.map((prof, idx) => (
            <div
              key={prof.id}
              className={`rounded-md border p-2.5 space-y-2 ${
                prof.isDefault
                  ? "border-emerald-300 bg-emerald-50/30"
                  : "border-slate-200 bg-slate-50/50"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-1 min-w-[160px]">
                  <input
                    type="text"
                    value={prof.label}
                    onChange={(e) => handleUpdate(idx, "label", e.target.value)}
                    placeholder="Label (e.g., Home, Office)"
                    className="w-40 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {prof.isDefault ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                      <Star className="w-3 h-3" />
                      Default
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSetDefault(idx)}
                      className="text-[11px] font-medium text-blue-600 hover:underline cursor-pointer"
                    >
                      Set Default
                    </button>
                  )}
                </div>

                {!prof.isDefault && (
                  <button
                    type="button"
                    onClick={() => handleRemove(idx)}
                    className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                    title="Remove profile"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="grid gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  value={prof.name}
                  onChange={(e) => handleUpdate(idx, "name", e.target.value)}
                  placeholder="Contact / business name"
                  className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="tel"
                  value={prof.phone}
                  onChange={(e) => handleUpdate(idx, "phone", e.target.value)}
                  placeholder="Phone"
                  className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="email"
                  value={prof.email || ""}
                  onChange={(e) => handleUpdate(idx, "email", e.target.value)}
                  placeholder="Email (optional)"
                  className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={prof.address}
                  onChange={(e) => handleUpdate(idx, "address", e.target.value)}
                  placeholder="Street / venue address"
                  className="flex-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {prof.address.trim() && (
                  <a
                    href={getGoogleMapsSearchUrl(prof.address.trim())}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-medium text-blue-700 hover:bg-blue-100 shrink-0"
                    title="Verify in Google Maps"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Maps
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
