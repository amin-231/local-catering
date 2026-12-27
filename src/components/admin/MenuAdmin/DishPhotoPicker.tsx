/**
 * @fileoverview Dish photo picker backed strictly by the Firebase `savedImages`
 * library. Menu items can ONLY use photos saved inside Firebase — uploads,
 * online search picks, and pasted links are all compressed and saved into
 * `savedImages` first, then selected from the reusable library grid.
 */
import { useRef, useState, type ClipboardEvent } from "react";
import {
  CheckCircle2,
  ClipboardPaste,
  Download,
  ExternalLink,
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import {
  getGoogleImagesUrl,
  searchOnlineFoodPhotos,
  type OnlinePhotoResult,
} from "../../../lib/imageUtils";
import {
  deleteSavedImage,
  saveUrlImageToLibrary,
  uploadImageToLibrary,
} from "./savedImagesActions";
import { useSavedImages } from "./useSavedImages";

interface DishPhotoPickerProps {
  /** Current dish name used to label new photos and seed online search. */
  dishName: string;
  /** Optional menu category ID used to auto-categorize new photos and filter the picker. */
  categoryId?: string;
  /** Optional category name appended after `dishName` when seeding online photo search. */
  categoryName?: string;
  /** Currently selected `savedImages` document ID, if any. */
  imageId: string;
  /** Currently selected permanent Firebase data URL (never an external link). */
  imageUrl: string;
  /** Updates both `imageId` and `imageUrl` on the parent form. */
  onChange: (next: { imageId: string; imageUrl: string }) => void;
  /** Compact spacing for inline edit forms. */
  compact?: boolean;
}

/** Lets admins pick from saved Firebase photos or add new permanent photos to the library. */
export default function DishPhotoPicker({
  dishName,
  categoryId,
  categoryName,
  imageId,
  imageUrl,
  onChange,
  compact = false,
}: DishPhotoPickerProps) {
  const { savedImages, loading: loadingLibrary, error: libraryError } =
    useSavedImages();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [libraryFilter, setLibraryFilter] = useState("");
  const [libraryScope, setLibraryScope] = useState<"all" | "category">("all");
  const [pasteUrl, setPasteUrl] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [results, setResults] = useState<OnlinePhotoResult[]>([]);
  const [busyMessage, setBusyMessage] = useState("");
  const [actionError, setActionError] = useState("");

  const isBusy = Boolean(busyMessage);

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    setBusyMessage("Compressing & saving photo to Firebase...");
    setActionError("");
    try {
      const saved = await uploadImageToLibrary(
        file,
        dishName.trim() || undefined,
        categoryId,
      );
      onChange({ imageId: saved.id, imageUrl: saved.dataUrl });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not upload that photo.",
      );
    } finally {
      setBusyMessage("");
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSavePastedUrl = async () => {
    const trimmed = pasteUrl.trim();
    if (!trimmed) {
      setActionError("Paste a direct image link (https://...) first.");
      return;
    }
    setBusyMessage("Downloading & saving photo to Firebase...");
    setActionError("");
    try {
      const saved = await saveUrlImageToLibrary(
        trimmed,
        dishName.trim() || "Saved Dish Photo",
        "url",
        categoryId,
      );
      onChange({ imageId: saved.id, imageUrl: saved.dataUrl });
      setPasteUrl("");
    } catch (err) {
      if (err instanceof Error && err.message === "CORS_BLOCKED") {
        setActionError(
          "That website blocks direct link copying. Easy fix: right-click the photo → Copy Image, then click inside this box and press Ctrl+V / Cmd+V (or tap Paste Image). You can also save it and click Upload to Library.",
        );
      } else {
        setActionError(
          err instanceof Error
            ? err.message
            : "Could not save a copy of that image to Firebase.",
        );
      }
    } finally {
      setBusyMessage("");
    }
  };

  const runSearch = async (rawQuery: string) => {
    const q = rawQuery.trim();
    if (!q) {
      setSearchError("Type a dish name (e.g., Lasagna, Tacos, Pasta Salad).");
      return;
    }
    setSearching(true);
    setSearchError("");
    try {
      const found = await searchOnlineFoodPhotos(q);
      setResults(found);
      if (found.length === 0) {
        setSearchError(
          "No matching photos found. Try a simpler name or click Google Images.",
        );
      }
    } catch (err) {
      setSearchError(
        err instanceof Error ? err.message : "Could not search online photos.",
      );
    } finally {
      setSearching(false);
    }
  };

  /** Saves an image pasted directly via Ctrl+V / Cmd+V (bypasses CORS completely). */
  const handleContainerPaste = async (e: ClipboardEvent<HTMLDivElement>) => {
    const items = Array.from(e.clipboardData?.items || []);
    const imageItem = items.find((item) => item.type.startsWith("image/"));
    if (!imageItem) return;
    const file = imageItem.getAsFile();
    if (!file) return;
    e.preventDefault();
    await handleFileUpload(file);
  };

  /** Reads an image blob from the clipboard via the "Paste Image" button. */
  const handlePasteButtonClick = async () => {
    setActionError("");
    if (!navigator.clipboard || typeof navigator.clipboard.read !== "function") {
      setActionError(
        "Click inside the photo box and press Ctrl+V (Windows) or Cmd+V (Mac) to paste a copied image.",
      );
      return;
    }
    try {
      const clipboardItems = await navigator.clipboard.read();
      for (const item of clipboardItems) {
        const imgType = item.types.find((t) => t.startsWith("image/"));
        if (imgType) {
          const blob = await item.getType(imgType);
          const ext = imgType.split("/")[1] || "png";
          const file = new File([blob], `pasted-dish.${ext}`, {
            type: imgType,
          });
          await handleFileUpload(file);
          return;
        }
      }
      setActionError(
        "No image found in your clipboard. Right-click any photo online → Copy Image, then click Paste Image again.",
      );
    } catch {
      setActionError(
        "Click inside the photo box and press Ctrl+V (Windows) or Cmd+V (Mac) to paste a copied image.",
      );
    }
  };

  const handleSelectOnlinePhoto = async (photo: OnlinePhotoResult) => {
    setBusyMessage("Saving copy to Firebase library...");
    setActionError("");
    try {
      const saved = await saveUrlImageToLibrary(
        photo.imageUrl,
        dishName.trim() || photo.title,
        "online",
        categoryId,
      );
      onChange({ imageId: saved.id, imageUrl: saved.dataUrl });
      setShowSearch(false);
    } catch (err) {
      setActionError(
        err instanceof Error && err.message === "CORS_BLOCKED"
          ? "That photo host blocked copying. Right-click the photo → Copy Image, then press Ctrl+V / Cmd+V here (or upload from your device)."
          : err instanceof Error
            ? err.message
            : "Could not save that online photo to Firebase.",
      );
    } finally {
      setBusyMessage("");
    }
  };

  const filteredLibrary = savedImages.filter((img) => {
    if (libraryScope === "category" && categoryId && img.categoryId !== categoryId) {
      return false;
    }
    const q = libraryFilter.trim().toLowerCase();
    if (!q) return true;
    return img.label.toLowerCase().includes(q);
  });

  const defaultSearchSeed = [categoryName?.trim(), dishName.trim()]
    .filter(Boolean)
    .join(" ");
  const googleSearchTerm =
    searchQuery.trim() || defaultSearchSeed || "catering";

  return (
    <div
      onPaste={(e) => void handleContainerPaste(e)}
      className={`rounded-lg border border-slate-200 bg-slate-50/70 ${
        compact ? "p-3 space-y-3" : "p-4 space-y-3.5"
      }`}
    >
      {/* Header + Add New Photo Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5">
            <ImageIcon className="w-3.5 h-3.5 text-amber-600" />
            Dish Photo (Saved Library Only)
          </span>
          {imageUrl && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
              <CheckCircle2 className="w-3 h-3" />
              Saved in Firebase
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => void handleFileUpload(e.target.files?.[0])}
          />
          <button
            type="button"
            disabled={isBusy}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload to Library
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => void handlePasteButtonClick()}
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100 disabled:opacity-60 cursor-pointer"
            title="Copy any image online (right-click → Copy Image) and paste it straight into Firebase"
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            Paste Image
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => {
              if (!showSearch) {
                const seed = searchQuery.trim() || defaultSearchSeed;
                setSearchQuery(seed);
                setShowSearch(true);
                if (seed && results.length === 0) void runSearch(seed);
              } else {
                setShowSearch(false);
              }
            }}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer disabled:opacity-60 ${
              showSearch
                ? "border-amber-400 bg-amber-100 text-amber-900"
                : "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            Find Online
          </button>

          {imageUrl && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onChange({ imageId: "", imageUrl: "" })}
              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-100 cursor-pointer"
              title="Remove photo from this dish"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Unselect
            </button>
          )}
        </div>
      </div>

      {/* Currently Selected Preview + Paste Link to Save into Library */}
      <div className="flex flex-col sm:flex-row sm:items-start gap-3">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={dishName || "Selected dish"}
            className="w-16 h-16 rounded-lg object-cover border-2 border-emerald-500 bg-white shrink-0"
          />
        ) : (
          <div className="w-16 h-16 rounded-lg border border-dashed border-slate-300 bg-white flex items-center justify-center text-slate-300 shrink-0">
            <ImageIcon className="w-6 h-6" />
          </div>
        )}

        <div className="flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              type="text"
              value={pasteUrl}
              onChange={(e) => {
                setActionError("");
                setPasteUrl(e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void handleSavePastedUrl();
                }
              }}
              placeholder="Paste image link (https://...) to save permanently to library"
              className="flex-1 min-w-[180px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="button"
              disabled={isBusy || !pasteUrl.trim()}
              onClick={() => void handleSavePastedUrl()}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Save to Library
            </button>
          </div>
          <p className="text-[11px] text-slate-500">
            Only photos saved inside your Firebase library can be used on menu
            items. If a link blocks copying, right-click any photo &rarr;{" "}
            <strong>Copy Image</strong>, then click{" "}
            <strong>Paste Image</strong> (or press <strong>Ctrl+V / Cmd+V</strong>).
          </p>
        </div>
      </div>

      {/* Busy / Error feedback */}
      {busyMessage && (
        <div className="rounded-lg bg-blue-50 border border-blue-200 px-3 py-2 text-xs text-blue-800 inline-flex items-center gap-2">
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
          {busyMessage}
        </div>
      )}
      {actionError && (
        <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          {actionError}
        </p>
      )}

      {/* Online Photo Search (saves selected result permanently to Firebase library) */}
      {showSearch && (
        <div className="rounded-lg border border-amber-200 bg-white p-3 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void runSearch(searchQuery);
                }
              }}
              placeholder="Search dish photo (e.g., Pasta Tray, Garden Salad, Cookies)"
              className="flex-1 min-w-[180px] rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            <button
              type="button"
              disabled={searching}
              onClick={() => void runSearch(searchQuery)}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-60 cursor-pointer"
            >
              {searching ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Search className="w-3.5 h-3.5" />
              )}
              Search
            </button>
            <a
              href={getGoogleImagesUrl(googleSearchTerm)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
            >
              Google Images
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {searchError && (
            <p className="text-[11px] text-amber-800">{searchError}</p>
          )}

          {searching ? (
            <p className="text-xs text-slate-500 py-3 text-center">
              Searching free food photos...
            </p>
          ) : (
            results.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {results.map((photo) => (
                  <button
                    key={photo.id}
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleSelectOnlinePhoto(photo)}
                    title={`Save permanent copy of ${photo.title} into Firebase library`}
                    className="group relative rounded-lg overflow-hidden border-2 border-transparent hover:border-emerald-500 bg-slate-100 aspect-[4/3] disabled:opacity-50 cursor-pointer"
                  >
                    <img
                      src={photo.thumbUrl}
                      alt={photo.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-slate-900/65 text-white text-[10px] py-0.5 px-1.5 opacity-0 group-hover:opacity-100 transition-opacity truncate">
                      Save &amp; Use
                    </span>
                  </button>
                ))}
              </div>
            )
          )}
          <p className="text-[10px] text-slate-400">
            Clicking a photo downloads and saves a permanent copy in your
            Firebase library (Wikimedia Commons).
          </p>
        </div>
      )}

      {/* Saved Firebase Image Library Grid */}
      <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1.5">
              <FolderOpen className="w-3.5 h-3.5 text-emerald-600" />
              Saved Firebase Library ({filteredLibrary.length})
            </span>
            {categoryId && (
              <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[10px]">
                <button
                  type="button"
                  onClick={() => setLibraryScope("all")}
                  className={`rounded px-2 py-0.5 font-medium cursor-pointer ${
                    libraryScope === "all"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setLibraryScope("category")}
                  className={`rounded px-2 py-0.5 font-medium cursor-pointer ${
                    libraryScope === "category"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  This Category
                </button>
              </div>
            )}
          </div>
          {savedImages.length > 4 && (
            <input
              type="text"
              value={libraryFilter}
              onChange={(e) => setLibraryFilter(e.target.value)}
              placeholder="Filter saved photos..."
              className="w-44 rounded-md border border-slate-300 px-2.5 py-1 text-[11px] focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          )}
        </div>

        {libraryError && (
          <p className="text-[11px] text-red-600">{libraryError}</p>
        )}

        {loadingLibrary ? (
          <p className="text-xs text-slate-500 py-2">
            Loading saved photos...
          </p>
        ) : savedImages.length === 0 ? (
          <p className="text-xs text-slate-400 py-2">
            No saved photos yet. Use <strong>Upload to Library</strong>,{" "}
            <strong>Find Online</strong>, or paste a link above to add your
            first photo.
          </p>
        ) : filteredLibrary.length === 0 ? (
          <p className="text-xs text-slate-400 py-2">
            No saved photos match &ldquo;{libraryFilter.trim()}&rdquo;.
          </p>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2 max-h-56 overflow-y-auto pr-1">
            {filteredLibrary.map((img) => {
              const selected =
                (imageId && img.id === imageId) ||
                (!imageId && imageUrl === img.dataUrl);
              return (
                <div
                  key={img.id}
                  className={`group relative rounded-lg overflow-hidden border-2 bg-slate-100 ${
                    selected
                      ? "border-emerald-500 ring-2 ring-emerald-200"
                      : "border-slate-200 hover:border-amber-400"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      onChange({ imageId: img.id, imageUrl: img.dataUrl })
                    }
                    className="block w-full aspect-square cursor-pointer"
                    title={`Use "${img.label}"`}
                  >
                    <img
                      src={img.dataUrl}
                      alt={img.label}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </button>
                  {selected && (
                    <span className="pointer-events-none absolute top-1 left-1 rounded bg-emerald-600 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                      In Use
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (selected) {
                        onChange({ imageId: "", imageUrl: "" });
                      }
                      void deleteSavedImage(img);
                    }}
                    className="absolute top-1 right-1 rounded bg-slate-900/70 p-1 text-white opacity-0 group-hover:opacity-100 hover:bg-red-600 transition-opacity cursor-pointer"
                    title={`Delete "${img.label}" from library`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                  <p className="text-[10px] text-slate-600 bg-white/95 px-1.5 py-0.5 truncate border-t border-slate-100">
                    {img.label}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
