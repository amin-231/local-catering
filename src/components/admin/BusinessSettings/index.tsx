/**
 * @fileoverview Admin page for managing public business contact details
 * (business name, phone, email, pick-up area, hours, and optional note) stored
 * in Firestore at `siteSettings/business`.
 */
import { useRef, useState, type FormEvent } from "react";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import {
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Phone,
  Save,
  Store,
  Trash2,
  Upload,
} from "lucide-react";
import { db } from "../../../lib/firebase";
import { compressImageFile } from "../../../lib/imageUtils";
import { toTelHref, useSiteSettings } from "../../../lib/siteSettings";
import type { BusinessInfo } from "../../../types/settings";
import BrandLogo from "../../shared/BrandLogo";

/** Inner form keyed on loaded settings so fields reflect Firestore cleanly without sync effects. */
function BusinessSettingsForm({
  initialInfo,
}: {
  initialInfo: BusinessInfo;
}) {
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [form, setForm] = useState<BusinessInfo>(initialInfo);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState("");
  const [error, setError] = useState("");

  const handleLogoFile = async (file?: File | null) => {
    if (!file) return;
    setUploadingLogo(true);
    setError("");
    setSavedMessage("");
    try {
      const compressed = await compressImageFile(file);
      update("logoDataUrl", compressed);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not process logo image.",
      );
    } finally {
      setUploadingLogo(false);
      if (logoInputRef.current) logoInputRef.current.value = "";
    }
  };

  const update = <K extends keyof BusinessInfo>(
    key: K,
    value: BusinessInfo[K],
  ) => {
    setSavedMessage("");
    setError("");
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMessage("");
    setError("");

    try {
      await setDoc(
        doc(db, "siteSettings", "business"),
        {
          businessName: form.businessName.trim() || "Local Catering",
          logoDataUrl: form.logoDataUrl || "",
          phone: form.phone.trim(),
          email: form.email.trim(),
          pickupArea: form.pickupArea.trim(),
          hours: form.hours.trim(),
          note: form.note.trim(),
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
      setSavedMessage(
        "Business contact info saved! Customers now see it across the website and receipts.",
      );
    } catch (err) {
      console.error("Failed to save business settings:", err);
      setError(
        "Could not save business info. Make sure the latest Firestore rules are published.",
      );
    } finally {
      setSaving(false);
    }
  };

  const hasAnyContact = Boolean(
    form.phone.trim() || form.email.trim() || form.pickupArea.trim(),
  );

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5"
      >
        {/* Brand Name & Optional Custom Logo */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-800">
              Brand Logo (Optional)
            </p>
            <BrandLogo
              name={form.businessName}
              logoDataUrl={form.logoDataUrl}
            />
            <p className="text-[11px] text-slate-500">
              Appears in the storefront header, footer, admin bar, and printed
              PDF receipts.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={logoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => void handleLogoFile(e.target.files?.[0])}
            />
            <button
              type="button"
              disabled={uploadingLogo}
              onClick={() => logoInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              {uploadingLogo
                ? "Processing..."
                : form.logoDataUrl
                  ? "Change Logo"
                  : "Upload Logo"}
            </button>
            {form.logoDataUrl && (
              <button
                type="button"
                onClick={() => update("logoDataUrl", "")}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-red-50 hover:text-red-600 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove Logo
              </button>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Business Name
            </label>
            <input
              type="text"
              value={form.businessName}
              onChange={(e) => update("businessName", e.target.value)}
              placeholder="Local Catering"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Business Phone Number
            </label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => update("phone", e.target.value)}
              placeholder="e.g., (555) 123-4567"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Business Email Address
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
              placeholder="e.g., orders@yourdomain.com"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Pick-up Area / City (Public)
            </label>
            <input
              type="text"
              value={form.pickupArea}
              onChange={(e) => update("pickupArea", e.target.value)}
              placeholder="e.g., Edison, NJ (exact address shared after booking)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Hours / Best Time to Call
            </label>
            <input
              type="text"
              value={form.hours}
              onChange={(e) => update("hours", e.target.value)}
              placeholder="e.g., Tue–Sun, 10:00 AM – 7:00 PM"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Optional Note for Customers
            </label>
            <textarea
              rows={2}
              value={form.note}
              onChange={(e) => update("note", e.target.value)}
              placeholder="e.g., Text or call anytime for large weekend events and custom menus."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}

        {savedMessage && (
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-800 inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{savedMessage}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-5 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? "Saving..." : "Save Contact Info"}
          </button>
          <p className="text-[11px] text-slate-500">
            Tip: Leave your street address out of Pick-up Area if you prefer
            sharing only your town/neighborhood publicly.
          </p>
        </div>
      </form>

      {/* Live Preview */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Public Preview (Shown on Footer, About, Policies, My Orders &amp;
          Receipts)
        </p>
        {!hasAnyContact ? (
          <p className="text-sm text-slate-500">
            Add your phone number, email, or pick-up area above to display it on
            your website.
          </p>
        ) : (
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-700">
            {form.phone.trim() && (
              <a
                href={toTelHref(form.phone)}
                className="inline-flex items-center gap-1.5 text-teal-700 hover:underline font-medium"
              >
                <Phone className="w-4 h-4" />
                {form.phone.trim()}
              </a>
            )}
            {form.email.trim() && (
              <a
                href={`mailto:${form.email.trim()}`}
                className="inline-flex items-center gap-1.5 text-teal-700 hover:underline font-medium"
              >
                <Mail className="w-4 h-4" />
                {form.email.trim()}
              </a>
            )}
            {form.pickupArea.trim() && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-slate-400" />
                Pick-up: {form.pickupArea.trim()}
              </span>
            )}
            {form.hours.trim() && (
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <Clock className="w-4 h-4 text-slate-400" />
                {form.hours.trim()}
              </span>
            )}
          </div>
        )}
        {form.note.trim() && (
          <p className="text-xs text-slate-600 pt-1">{form.note.trim()}</p>
        )}
      </div>
    </div>
  );
}

/** Admin portal page for editing public business contact details. */
export default function BusinessSettings() {
  const { businessInfo, loading } = useSiteSettings();
  const formKey = [
    loading ? "loading" : "ready",
    businessInfo.businessName,
    businessInfo.logoDataUrl || "",
    businessInfo.phone,
    businessInfo.email,
    businessInfo.pickupArea,
    businessInfo.hours,
    businessInfo.note,
  ].join("|");

  return (
    <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-start gap-3">
        <div className="p-3 rounded-xl bg-teal-100 text-teal-700 shrink-0">
          <Store className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">
            Business Contact &amp; Pick-up Info
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Everything saved here is displayed publicly so customers know how to
            reach you to ask questions, pick up orders, or call to cancel.
          </p>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Loading business settings...</p>
      ) : (
        <BusinessSettingsForm key={formKey} initialInfo={businessInfo} />
      )}
    </main>
  );
}
