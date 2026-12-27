/**
 * @fileoverview Admin editor tab for managing the 8 public storefront showcase
 * photo slots (`Home Hero`, `Featured Dish 1-3`, `About Hero`, `About Story`,
 * `Menu Banner`, `Login Welcome`). Images are compressed client-side to fit
 * comfortably in Firestore (`showcaseMedia/{slotId}`) with zero Storage billing.
 */
import { useRef, useState } from "react";
import { RotateCcw, Save, Upload } from "lucide-react";
import { compressImageFile } from "../../../lib/imageUtils";
import {
  clearShowcaseSlot,
  saveShowcaseSlot,
  SHOWCASE_SLOTS,
  useShowcaseMedia,
} from "../../../lib/showcaseMedia";
import type { ShowcaseMediaItem, ShowcaseSlotDef } from "../../../types/showcase";
import ShowcaseImage from "../../shared/ShowcaseImage";

function ShowcaseSlotCard({
  slot,
  saved,
}: {
  slot: ShowcaseSlotDef;
  saved?: ShowcaseMediaItem;
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [dataUrl, setDataUrl] = useState(saved?.dataUrl || "");
  const [title, setTitle] = useState(saved?.title || slot.defaultTitle);
  const [subtitle, setSubtitle] = useState(
    saved?.subtitle || slot.defaultSubtitle,
  );
  const [alt, setAlt] = useState(saved?.alt || slot.defaultAlt);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const handleFileChange = async (file?: File | null) => {
    if (!file) return;
    setUploading(true);
    setNotice("");
    try {
      const compressed = await compressImageFile(file);
      setDataUrl(compressed);
      setNotice("Image ready — click Save Slot to publish.");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not process image.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setNotice("");
    try {
      await saveShowcaseSlot({
        id: slot.id,
        dataUrl,
        title,
        subtitle,
        alt,
      });
      setNotice("Saved! Public page updated live.");
    } catch (err) {
      console.error("Failed to save showcase slot:", err);
      alert("Could not save this slot. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (
      !confirm(
        `Reset "${slot.pageLabel}: ${slot.label}" back to the default placeholder?`,
      )
    ) {
      return;
    }
    setSaving(true);
    setNotice("");
    try {
      await clearShowcaseSlot(slot.id);
      setDataUrl("");
      setTitle(slot.defaultTitle);
      setSubtitle(slot.defaultSubtitle);
      setAlt(slot.defaultAlt);
      setNotice("Reset to default placeholder.");
    } catch (err) {
      console.error("Failed to reset showcase slot:", err);
      alert("Could not reset this slot. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col">
      <div className="aspect-[16/9] bg-slate-100 overflow-hidden border-b border-slate-100">
        <ShowcaseImage
          src={dataUrl}
          alt={alt || slot.defaultAlt}
          placeholderTitle={title || slot.defaultTitle}
          placeholderSubtitle={slot.aspectHint}
        />
      </div>

      <div className="p-4 space-y-3 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-block rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-800 uppercase tracking-wide">
              {slot.pageLabel}
            </span>
            <h3 className="text-sm font-semibold text-slate-900 mt-1">
              {slot.label}
            </h3>
            <p className="text-[11px] text-slate-500">{slot.aspectHint}</p>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => void handleFileChange(e.target.files?.[0])}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 cursor-pointer shrink-0"
          >
            <Upload className="w-3.5 h-3.5" />
            {uploading ? "Processing..." : dataUrl ? "Replace" : "Upload"}
          </button>
        </div>

        {slot.hasTextFields && (
          <div className="space-y-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                Card Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                Short Description
              </label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                maxLength={240}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
            Image Alt Text (Accessibility)
          </label>
          <input
            type="text"
            value={alt}
            onChange={(e) => setAlt(e.target.value)}
            maxLength={200}
            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        {notice && (
          <p className="text-[11px] font-medium text-emerald-700">{notice}</p>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-1 mt-auto">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? "Saving..." : "Save Slot"}
          </button>
          {(saved || dataUrl) && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleReset()}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-red-50 hover:text-red-600 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Displays all editable storefront showcase slots in a responsive card grid. */
export default function ShowcaseTab() {
  const { showcaseMedia, loading } = useShowcaseMedia();

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950 leading-relaxed">
        <strong>Storefront Showcase Photos:</strong> Upload your own photos (and
        titles/descriptions for the Home featured dish cards) for every public
        banner. Any slot left empty shows a clean built-in placeholder
        automatically — no broken images or hardcoded brand assets.
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Loading showcase slots...</p>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {SHOWCASE_SLOTS.map((slot) => {
            const saved = showcaseMedia[slot.id];
            return (
              <ShowcaseSlotCard
                key={`${slot.id}:${saved?.updatedAt?.toMillis() ?? "empty"}`}
                slot={slot}
                saved={saved}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
