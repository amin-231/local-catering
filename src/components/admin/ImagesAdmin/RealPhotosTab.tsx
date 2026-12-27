/**
 * @fileoverview Dedicated "Real Photos Gallery" tab inside ImagesAdmin.
 * Stored strictly in the separate `realPhotos` Firestore collection — accepts
 * ONLY real camera/device uploads (no online search or external links) and is
 * showcased publicly on the Home page.
 */
import { useRef, useState } from "react";
import {
  Camera,
  Check,
  Loader2,
  Pencil,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  deleteRealPhoto,
  updateRealPhoto,
  uploadRealPhoto,
  useRealPhotos,
} from "../../../lib/realPhotos";
import type { RealPhoto } from "../../../types/menu";

/** Manages authentic homemade photos displayed in the Home page gallery. */
export default function RealPhotosTab() {
  const { realPhotos, loading, error } = useRealPhotos();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [caption, setCaption] = useState("");
  const [dishName, setDishName] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCaption, setEditCaption] = useState("");
  const [editDishName, setEditDishName] = useState("");
  const [zoomed, setZoomed] = useState<RealPhoto | null>(null);

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setUploadError("");
    try {
      await uploadRealPhoto(file, caption, dishName);
      setCaption("");
      setDishName("");
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Could not upload real photo.",
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSaveEdit = async (id: string) => {
    await updateRealPhoto(id, {
      caption: editCaption,
      dishName: editDishName,
    });
    setEditingId(null);
  };

  return (
    <>
      {zoomed && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/80 flex items-center justify-center p-4"
          onClick={() => setZoomed(null)}
        >
          <div
            className="relative max-w-xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomed(null)}
              className="absolute top-3 right-3 rounded-full bg-white/90 p-1.5 text-slate-700 hover:bg-white shadow cursor-pointer"
              title="Close preview"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={zoomed.dataUrl}
              alt={zoomed.caption}
              className="w-full max-h-[75vh] object-contain bg-slate-100"
            />
            <div className="px-4 py-3 border-t border-slate-100 space-y-0.5">
              {zoomed.dishName && (
                <p className="text-xs font-semibold text-amber-700">
                  {zoomed.dishName}
                </p>
              )}
              <p className="text-sm text-slate-800">{zoomed.caption}</p>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-6">
        <section className="bg-white rounded-2xl border border-rose-200 p-6 shadow-sm space-y-4">
          <div className="flex items-start gap-2.5">
            <Camera className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Upload Real Kitchen Photo (Home Page Gallery)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                This library is completely separate from online menu photos —{" "}
                <strong>upload only real photos you took yourself</strong>. They
                appear publicly on your Home page under{" "}
                <em>Fresh From Our Kitchen</em>.
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Caption (Shown under photo)
              </label>
              <input
                type="text"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="e.g., Fresh catering tray set up for a 50-guest birthday"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Dish Name (Optional)
              </label>
              <input
                type="text"
                value={dishName}
                onChange={(e) => setDishName(e.target.value)}
                placeholder="e.g., Herb Roasted Chicken"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => void handleUpload(e.target.files?.[0])}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
            >
              {uploading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              {uploading ? "Uploading..." : "Upload Real Photo"}
            </button>
            <p className="text-[11px] text-slate-500">
              No online search or links here — device/camera uploads only.
            </p>
          </div>

          {uploadError && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {uploadError}
            </p>
          )}
        </section>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <p className="text-sm text-slate-500">Loading real photos...</p>
        ) : realPhotos.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-2">
            <Camera className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm text-slate-500">
              No real kitchen photos uploaded yet. The Home page gallery stays
              hidden until you upload your first photo above.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
            {realPhotos.map((photo) => {
              const isEditing = editingId === photo.id;
              return (
                <div
                  key={photo.id}
                  className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => setZoomed(photo)}
                    className="block w-full aspect-[4/3] bg-slate-100 overflow-hidden hover:opacity-95 cursor-pointer"
                  >
                    <img
                      src={photo.dataUrl}
                      alt={photo.caption}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </button>

                  <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                    {isEditing ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={editCaption}
                          onChange={(e) => setEditCaption(e.target.value)}
                          placeholder="Caption"
                          className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs"
                        />
                        <input
                          type="text"
                          value={editDishName}
                          onChange={(e) => setEditDishName(e.target.value)}
                          placeholder="Dish name (optional)"
                          className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs"
                        />
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleSaveEdit(photo.id)}
                            className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-rose-700 cursor-pointer"
                          >
                            <Check className="w-3 h-3" />
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded-md border border-slate-300 px-2 py-1 text-[11px] text-slate-600 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="space-y-0.5">
                          {photo.dishName && (
                            <p className="text-[11px] font-semibold text-amber-700">
                              {photo.dishName}
                            </p>
                          )}
                          <p className="text-xs text-slate-700">
                            {photo.caption}
                          </p>
                        </div>
                        <div className="flex items-center justify-end gap-1 pt-1 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(photo.id);
                              setEditCaption(photo.caption);
                              setEditDishName(photo.dishName || "");
                            }}
                            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-slate-600 hover:bg-slate-100 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteRealPhoto(photo)}
                            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-slate-500 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            Delete
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
