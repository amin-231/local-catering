/**
 * @fileoverview Displays a single saved contact/venue profile card with inline
 * editing, "Set Default", delete actions, and a Google Maps link for addresses.
 */
import {
  ExternalLink,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Star,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import { getGoogleMapsSearchUrl } from "../../../lib/customerAddresses";
import type { CustomerProfile } from "../../../types/customer";
import ProfileForm from "./ProfileForm";
import type { ProfileFormInput } from "./profileActions";

/** Props for {@link ProfileCard}. */
interface ProfileCardProps {
  /** Saved profile entry to render. */
  profile: CustomerProfile;
  /** True when this card is swapped into inline edit mode. */
  isEditing: boolean;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onSaveEdit: (input: ProfileFormInput) => Promise<void>;
  onSetDefault: () => void;
  onDelete: () => void;
}

/**
 * Renders a customer profile card or its inline {@link ProfileForm} editor.
 * Protects the active default profile from deletion.
 */
export default function ProfileCard({
  profile,
  isEditing,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onSetDefault,
  onDelete,
}: ProfileCardProps) {
  if (isEditing) {
    return (
      <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-5">
        <ProfileForm
          title={`Edit "${profile.label}"`}
          submitLabel="Save Changes"
          initialValues={{
            label: profile.label,
            name: profile.name,
            email: profile.email || "",
            phone: profile.phone || "",
            address: profile.address || "",
            isDefault: Boolean(profile.isDefault),
          }}
          hideDefaultToggle={Boolean(profile.isDefault)}
          onSubmit={onSaveEdit}
          onCancel={onCancelEdit}
        />
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border p-5 bg-white space-y-3 shadow-sm ${
        profile.isDefault
          ? "border-emerald-300 ring-1 ring-emerald-100"
          : "border-slate-200"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-semibold text-slate-900">
            {profile.label}
          </span>
          {profile.isDefault && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
              <Star className="w-3 h-3" />
              Default
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {!profile.isDefault && (
            <button
              type="button"
              onClick={onSetDefault}
              className="text-[11px] font-medium text-blue-600 hover:underline px-1.5 py-0.5 cursor-pointer"
            >
              Set Default
            </button>
          )}
          <button
            type="button"
            onClick={onStartEdit}
            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-slate-100 cursor-pointer"
            title="Edit saved profile"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          {!profile.isDefault && (
            <button
              type="button"
              onClick={onDelete}
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
              title="Delete saved profile"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="space-y-1.5 text-xs text-slate-600">
        <p className="inline-flex items-center gap-1.5 text-slate-800 font-medium">
          <UserIcon className="w-3.5 h-3.5 text-slate-400" />
          {profile.name}
        </p>
        {profile.email && (
          <p className="flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5 text-slate-400" />
            {profile.email}
          </p>
        )}
        <p className="flex items-center gap-1.5">
          <Phone className="w-3.5 h-3.5 text-slate-400" />
          {profile.phone || "No phone saved yet"}
        </p>
        {profile.address ? (
          <p className="flex items-start gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
            <a
              href={getGoogleMapsSearchUrl(profile.address)}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline text-slate-700 hover:text-blue-700 inline-flex items-center gap-1"
              title="Open in Google Maps"
            >
              <span>{profile.address}</span>
              <ExternalLink className="w-3 h-3 text-blue-500 shrink-0" />
            </a>
          </p>
        ) : (
          <p className="flex items-center gap-1.5 text-slate-400">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            No address saved yet
          </p>
        )}
      </div>
    </div>
  );
}
