/**
 * @fileoverview Customer "My Profile & Settings" page for managing saved names,
 * contact details, venues, and delivery addresses separately from order history.
 */
import { useState } from "react";
import { signOut, type User } from "firebase/auth";
import { doc, updateDoc } from "firebase/firestore";
import { CheckCircle2, ClipboardList, Flame, LogOut, Plus, RotateCcw, Save } from "lucide-react";
import { auth, db } from "../../../lib/firebase";
import { CUSTOMER_DIETARY_PREFERENCE_DEFAULTS } from "../../../lib/quickOptions";
import { useSiteSettings } from "../../../lib/siteSettings";
import { saveLocalCustomerPrefs, SPICE_LEVELS } from "../../../lib/spiceAndPrefs";
import DietaryTagsPicker from "../../shared/DietaryTagsPicker";
import SpiceLevelSlider from "../../shared/SpiceLevelSlider";
import ProfileCard from "./ProfileCard";
import ProfileForm from "./ProfileForm";
import {
  addCustomerProfile,
  deleteCustomerProfile,
  setDefaultCustomerProfile,
  updateCustomerProfile,
  type ProfileFormInput,
} from "./profileActions";
import { useCustomerProfileData } from "./useCustomerProfileData";

/** Props for {@link CustomerProfile}. */
interface CustomerProfileProps {
  /** Currently authenticated Firebase customer user. */
  user: User;
  /** Navigates to the customer's separate "My Orders" view. */
  onGoToOrders: () => void;
}

function PreferencesCard({
  customerId,
  initialDietaryTags,
  initialSpiceLevel,
  showDietary,
  showSpice,
  onSaved,
}: {
  customerId: string;
  initialDietaryTags: string[];
  initialSpiceLevel: string;
  showDietary: boolean;
  showSpice: boolean;
  onSaved: (dietaryTags: string[], spiceLevel: string) => void;
}) {
  const [dietaryStr, setDietaryStr] = useState(() =>
    initialDietaryTags.join(", "),
  );
  const [spiceLevel, setSpiceLevel] = useState(
    () => initialSpiceLevel || "",
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    const cleanTags = dietaryStr
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    setSaving(true);
    setSaved(false);
    try {
      await updateDoc(doc(db, "customers", customerId), {
        preferredDietaryTags: cleanTags,
        preferredSpiceLevel: spiceLevel,
      });
      saveLocalCustomerPrefs({ dietaryTags: cleanTags, spiceLevel });
      onSaved(cleanTags, spiceLevel);
      setSaved(true);
    } catch (err) {
      console.error("Failed to save customer preferences:", err);
      alert("Could not save your preferences. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-sm space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">
          My Food &amp; Spice Preferences
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Save your usual preferences so the Menu can automatically highlight
          matching dishes (and pre-fill Checkout). You can always switch back to
          the full menu anytime.
        </p>
      </div>

      {showDietary && (
        <DietaryTagsPicker
          label="Saved Dietary Preferences (e.g., Vegan, Gluten-Free, Dairy-Free)"
          helperText="Matches dishes that are permanently made that way OR available on request."
          value={dietaryStr}
          onChange={(val) => {
            setSaved(false);
            setDietaryStr(val);
          }}
          defaultOptions={CUSTOMER_DIETARY_PREFERENCE_DEFAULTS}
          optionsKey="dietaryTags"
          placeholder="e.g., Halal, Soy-Free, Low Sugar"
          accent="emerald"
        />
      )}

      {showSpice &&
        (spiceLevel ? (
          <div className="space-y-2">
            <SpiceLevelSlider
              label="Default Spice / Hotness Level"
              value={spiceLevel}
              onChange={(val) => {
                setSaved(false);
                setSpiceLevel(val);
              }}
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setSaved(false);
                  setSpiceLevel("");
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Clear preference (use each dish&apos;s menu default)
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-600 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-slate-800">
                    Default Spice / Hotness Level (Optional)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Not set — Checkout will use each dish&apos;s default from
                    the menu unless you pick a personal preference below.
                  </p>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SPICE_LEVELS.map((lvl) => (
                <button
                  key={lvl.label}
                  type="button"
                  onClick={() => {
                    setSaved(false);
                    setSpiceLevel(lvl.label);
                  }}
                  className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:border-amber-400 hover:bg-amber-50 hover:text-amber-900 transition-colors cursor-pointer"
                >
                  {lvl.label}
                </button>
              ))}
            </div>
          </div>
        ))}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          {saving ? "Saving..." : "Save Preferences"}
        </button>
        {saved && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
            <CheckCircle2 className="w-4 h-4" />
            Saved! Your Menu and Checkout will use these preferences.
          </span>
        )}
      </div>
    </section>
  );
}

/**
 * Lets customers view, add, edit, promote, and delete their saved contact/venue
 * profiles. Local state is updated only after each Firestore write succeeds.
 */
export default function CustomerProfile({
  user,
  onGoToOrders,
}: CustomerProfileProps) {
  const { operations } = useSiteSettings();
  const {
    customerId,
    profiles,
    preferredDietaryTags,
    preferredSpiceLevel,
    setProfiles,
    setPreferences,
    error,
    loading,
  } = useCustomerProfileData(user);
  const showPrefsSection =
    operations.enableCustomerDietaryPrefs || operations.enableSpiceLevelSlider;
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);

  const handleAddProfile = async (input: ProfileFormInput) => {
    if (!customerId) return;
    try {
      const next = await addCustomerProfile(customerId, user, profiles, input);
      setProfiles(next);
      setShowAddForm(false);
    } catch (err) {
      console.error(err);
      alert("Could not save the new profile. Please try again.");
    }
  };

  const handleUpdateProfile = async (
    profileId: string,
    input: ProfileFormInput,
  ) => {
    if (!customerId) return;
    try {
      const next = await updateCustomerProfile(
        customerId,
        user,
        profiles,
        profileId,
        input,
      );
      setProfiles(next);
      setEditingProfileId(null);
    } catch (err) {
      console.error(err);
      alert("Could not update this profile. Please try again.");
    }
  };

  const handleSetDefault = async (profileId: string) => {
    if (!customerId) return;
    try {
      const next = await setDefaultCustomerProfile(
        customerId,
        user,
        profiles,
        profileId,
      );
      setProfiles(next);
    } catch (err) {
      console.error(err);
      alert("Could not update your default profile. Please try again.");
    }
  };

  const handleDelete = async (profileId: string) => {
    if (!customerId) return;
    try {
      const next = await deleteCustomerProfile(customerId, profiles, profileId);
      if (next) setProfiles(next);
    } catch (err) {
      console.error(err);
      alert("Could not delete this saved profile. Please try again.");
    }
  };

  return (
    <main className="max-w-4xl mx-auto px-4 py-8 sm:py-10 space-y-7">
      <section className="bg-gradient-to-br from-amber-50/75 via-white to-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="h-12 w-12 rounded-2xl bg-amber-100 text-amber-800 font-bold text-lg flex items-center justify-center shrink-0 uppercase">
            {(user.displayName || user.email || "G").charAt(0)}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              My Profile &amp; Settings
            </h1>
            <p className="text-sm text-slate-500">
              Manage saved names, venues, and preferences for{" "}
              <span className="font-medium text-slate-700">{user.email}</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onGoToOrders}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <ClipboardList className="w-4 h-4" />
            My Orders
          </button>
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </section>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {!loading && customerId && showPrefsSection && (
        <PreferencesCard
          key={`${preferredDietaryTags.join(",")}|${preferredSpiceLevel}`}
          customerId={customerId}
          initialDietaryTags={preferredDietaryTags}
          initialSpiceLevel={preferredSpiceLevel}
          showDietary={operations.enableCustomerDietaryPrefs}
          showSpice={operations.enableSpiceLevelSlider}
          onSaved={setPreferences}
        />
      )}

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Saved Names, Venues & Addresses
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Update existing information or add new presets to select quickly
              during checkout.
            </p>
          </div>
          {!showAddForm && (
            <button
              type="button"
              disabled={loading || !customerId}
              onClick={() => {
                setEditingProfileId(null);
                setShowAddForm(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add New Name / Address
            </button>
          )}
        </div>

        {showAddForm && (
          <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-5">
            <ProfileForm
              title="Add New Name, Venue, or Address"
              submitLabel="Save Profile"
              initialValues={{
                label: "",
                name: user.displayName || "",
                email: user.email || "",
                phone: "",
                address: "",
                isDefault: profiles.length === 0,
              }}
              onSubmit={handleAddProfile}
              onCancel={() => setShowAddForm(false)}
            />
          </div>
        )}

        {loading ? (
          <p className="text-sm text-slate-500">Loading saved profiles...</p>
        ) : profiles.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500 shadow-xs">
            No saved profiles yet. Click &ldquo;Add New Name / Address&rdquo;
            above to create one.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {profiles.map((prof) => (
              <ProfileCard
                key={prof.id}
                profile={prof}
                isEditing={editingProfileId === prof.id}
                onStartEdit={() => {
                  setShowAddForm(false);
                  setEditingProfileId(prof.id);
                }}
                onCancelEdit={() => setEditingProfileId(null)}
                onSaveEdit={(input) => handleUpdateProfile(prof.id, input)}
                onSetDefault={() => handleSetDefault(prof.id)}
                onDelete={() => handleDelete(prof.id)}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
