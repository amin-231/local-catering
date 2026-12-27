/**
 * @fileoverview Admin Photo Library page for managing all permanently saved
 * dish images in Firestore (`savedImages`), organized by menu category with an
 * "All" view, search, upload/paste/online-search, rename, recategorize, zoom, and delete.
 */
import { useMemo, useRef, useState, type ClipboardEvent } from "react";
import {
  Check,
  ClipboardPaste,
  Download,
  ExternalLink,
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  getGoogleImagesUrl,
  searchOnlineFoodPhotos,
  type OnlinePhotoResult,
} from "../../../lib/imageUtils";
import type { SavedImage } from "../../../types/menu";
import {
  deleteSavedImage,
  saveUrlImageToLibrary,
  updateSavedImage,
  uploadImageToLibrary,
} from "../MenuAdmin/savedImagesActions";
import { useMenuData } from "../MenuAdmin/useMenuData";
import { useSavedImages } from "../MenuAdmin/useSavedImages";
import RealPhotosTab from "./RealPhotosTab";
import ShowcaseTab from "./ShowcaseTab";

const SOURCE_LABELS: Record<SavedImage["sourceType"], string> = {
  upload: "Uploaded",
  online: "Online Search",
  url: "Saved Link",
};

/** Full-page Photo Library manager organized into `All`, menu categories, and `Uncategorized`. */
export default function ImagesAdmin() {
  const { categories, menuItems } = useMenuData();
  const { savedImages, loading, error: loadError } = useSavedImages();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [librarySection, setLibrarySection] = useState<
    "menu" | "real" | "showcase"
  >("menu");
  const [activeTab, setActiveTab] = useState<string>("all"); // "all" | "uncategorized" | categoryId
  const [filterQuery, setFilterQuery] = useState("");

  // Add-photo panel state
  const [newLabel, setNewLabel] = useState("");
  const [newCategoryId, setNewCategoryId] = useState("");
  const [pasteUrl, setPasteUrl] = useState("");
  const [showOnlineSearch, setShowOnlineSearch] = useState(false);
  const [onlineQuery, setOnlineQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [onlineResults, setOnlineResults] = useState<OnlinePhotoResult[]>([]);
  const [busyMessage, setBusyMessage] = useState("");
  const [actionError, setActionError] = useState("");

  // Inline card edit & zoom lightbox state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editCategoryId, setEditCategoryId] = useState("");
  const [zoomedImage, setZoomedImage] = useState<SavedImage | null>(null);

  const effectiveAddCategoryId =
    newCategoryId ||
    (activeTab !== "all" && activeTab !== "uncategorized" ? activeTab : "");

  // Count how many menu items reference each saved photo so admins know what's in use.
  const usageCountById = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of menuItems) {
      if (item.imageId) {
        counts[item.imageId] = (counts[item.imageId] || 0) + 1;
      }
    }
    return counts;
  }, [menuItems]);

  const categoryNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const cat of categories) {
      map[cat.id] = cat.name;
    }
    return map;
  }, [categories]);

  const countForTab = (tab: string) => {
    if (tab === "all") return savedImages.length;
    if (tab === "uncategorized") {
      return savedImages.filter(
        (img) => !img.categoryId || !categoryNameMap[img.categoryId],
      ).length;
    }
    return savedImages.filter((img) => img.categoryId === tab).length;
  };

  const filteredImages = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    return savedImages.filter((img) => {
      if (activeTab === "uncategorized") {
        if (img.categoryId && categoryNameMap[img.categoryId]) return false;
      } else if (activeTab !== "all") {
        if (img.categoryId !== activeTab) return false;
      }
      if (!q) return true;
      const catName = img.categoryId ? categoryNameMap[img.categoryId] || "" : "";
      return (
        img.label.toLowerCase().includes(q) ||
        catName.toLowerCase().includes(q)
      );
    });
  }, [savedImages, activeTab, filterQuery, categoryNameMap]);

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    setBusyMessage("Compressing & saving photo to Firebase...");
    setActionError("");
    try {
      await uploadImageToLibrary(
        file,
        newLabel.trim() || undefined,
        effectiveAddCategoryId,
      );
      setNewLabel("");
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not upload photo.",
      );
    } finally {
      setBusyMessage("");
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleContainerPaste = async (e: ClipboardEvent<HTMLElement>) => {
    const items = Array.from(e.clipboardData?.items || []);
    const imageItem = items.find((item) => item.type.startsWith("image/"));
    if (!imageItem) return;
    const file = imageItem.getAsFile();
    if (!file) return;
    e.preventDefault();
    await handleFileUpload(file);
  };

  const handlePasteButtonClick = async () => {
    setActionError("");
    if (!navigator.clipboard || typeof navigator.clipboard.read !== "function") {
      setActionError(
        "Click inside the Add Photo box and press Ctrl+V (Windows) or Cmd+V (Mac) to paste a copied image.",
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
        "No image found in your clipboard. Right-click any photo → Copy Image, then try again.",
      );
    } catch {
      setActionError(
        "Click inside the Add Photo box and press Ctrl+V (Windows) or Cmd+V (Mac) to paste a copied image.",
      );
    }
  };

  const handleSavePastedUrl = async () => {
    const trimmed = pasteUrl.trim();
    if (!trimmed) {
      setActionError("Paste a direct image link (https://...) first.");
      return;
    }
    setBusyMessage("Downloading & saving copy to Firebase...");
    setActionError("");
    try {
      await saveUrlImageToLibrary(
        trimmed,
        newLabel.trim() || "Saved Dish Photo",
        "url",
        effectiveAddCategoryId,
      );
      setPasteUrl("");
      setNewLabel("");
    } catch (err) {
      setActionError(
        err instanceof Error && err.message === "CORS_BLOCKED"
          ? "That website blocks direct link copying. Right-click the photo → Copy Image, then click Paste Image (or press Ctrl+V / Cmd+V)."
          : err instanceof Error
            ? err.message
            : "Could not save that image link.",
      );
    } finally {
      setBusyMessage("");
    }
  };

  const runOnlineSearch = async (rawQuery: string) => {
    const q = rawQuery.trim();
    if (!q) {
      setSearchError("Type a dish name (e.g., Pasta, Tacos, Garden Salad).");
      return;
    }
    setSearching(true);
    setSearchError("");
    try {
      const found = await searchOnlineFoodPhotos(q);
      setOnlineResults(found);
      if (found.length === 0) {
        setSearchError("No matching photos found. Try a simpler dish name.");
      }
    } catch (err) {
      setSearchError(
        err instanceof Error ? err.message : "Could not search online photos.",
      );
    } finally {
      setSearching(false);
    }
  };

  const handleSaveOnlinePhoto = async (photo: OnlinePhotoResult) => {
    setBusyMessage("Saving online photo copy to Firebase...");
    setActionError("");
    try {
      await saveUrlImageToLibrary(
        photo.imageUrl,
        newLabel.trim() || photo.title,
        "online",
        effectiveAddCategoryId,
      );
      setNewLabel("");
    } catch (err) {
      setActionError(
        err instanceof Error && err.message === "CORS_BLOCKED"
          ? "That photo host blocked copying. Right-click → Copy Image, then use Paste Image."
          : err instanceof Error
            ? err.message
            : "Could not save that photo.",
      );
    } finally {
      setBusyMessage("");
    }
  };

  const startEdit = (img: SavedImage) => {
    setEditingId(img.id);
    setEditLabel(img.label);
    setEditCategoryId(img.categoryId || "");
  };

  const handleSaveEdit = async (img: SavedImage) => {
    await updateSavedImage(img.id, {
      label: editLabel,
      categoryId: editCategoryId || null,
    });
    setEditingId(null);
  };

  const defaultPhotoSearch = [
    effectiveAddCategoryId ? categoryNameMap[effectiveAddCategoryId] || "" : "",
    newLabel.trim(),
  ]
    .filter(Boolean)
    .join(" ");
  const googleSearchTerm =
    onlineQuery.trim() || defaultPhotoSearch || "catering food";

  return (
    <>
      {zoomedImage && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4"
          onClick={() => setZoomedImage(null)}
        >
          <div
            className="relative max-w-xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomedImage(null)}
              className="absolute top-3 right-3 rounded-full bg-white/90 p-1.5 text-slate-700 hover:bg-white shadow cursor-pointer"
              title="Close preview"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={zoomedImage.dataUrl}
              alt={zoomedImage.label}
              className="w-full max-h-[75vh] object-contain bg-slate-100"
            />
            <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-900">
                {zoomedImage.label}
              </span>
              <span className="text-slate-500">
                {zoomedImage.categoryId && categoryNameMap[zoomedImage.categoryId]
                  ? categoryNameMap[zoomedImage.categoryId]
                  : "Uncategorized"}
              </span>
            </div>
          </div>
        </div>
      )}

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-3 rounded-xl bg-rose-100 text-rose-700 shrink-0">
              <ImageIcon className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-slate-900">
                Photo Libraries
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Manage reusable menu photos and your separate{" "}
                <strong>Real Kitchen Photos</strong> gallery for the Home page.
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setLibrarySection("menu")}
              className={`rounded-lg px-3.5 py-2 cursor-pointer transition-colors ${
                librarySection === "menu"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Menu Photo Library
            </button>
            <button
              type="button"
              onClick={() => setLibrarySection("real")}
              className={`rounded-lg px-3.5 py-2 cursor-pointer transition-colors ${
                librarySection === "real"
                  ? "bg-rose-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Real Photos (Gallery)
            </button>
            <button
              type="button"
              onClick={() => setLibrarySection("showcase")}
              className={`rounded-lg px-3.5 py-2 cursor-pointer transition-colors ${
                librarySection === "showcase"
                  ? "bg-amber-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Showcase Photos
            </button>
          </div>
        </div>

        {librarySection === "showcase" ? (
          <ShowcaseTab />
        ) : librarySection === "real" ? (
          <RealPhotosTab />
        ) : (
          <>
        {/* Add New Photo Card */}
        <section
          onPaste={(e) => void handleContainerPaste(e)}
          className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-slate-900">
              Add New Photo to Firebase
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => void handleFileUpload(e.target.files?.[0])}
              />
              <button
                type="button"
                disabled={Boolean(busyMessage)}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload Photo
              </button>
              <button
                type="button"
                disabled={Boolean(busyMessage)}
                onClick={() => void handlePasteButtonClick()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100 disabled:opacity-60 cursor-pointer"
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                Paste Image
              </button>
              <button
                type="button"
                disabled={Boolean(busyMessage)}
                onClick={() => {
                  setShowOnlineSearch((prev) => !prev);
                  if (!onlineQuery.trim() && newLabel.trim()) {
                    setOnlineQuery(newLabel.trim());
                  }
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer disabled:opacity-60 ${
                  showOnlineSearch
                    ? "border-amber-400 bg-amber-100 text-amber-900"
                    : "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                }`}
              >
                <Search className="w-3.5 h-3.5" />
                Find Online
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Photo Label (Optional)
              </label>
              <input
                type="text"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="e.g., Herb Roasted Chicken"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Category
              </label>
              <select
                value={effectiveAddCategoryId}
                onChange={(e) => setNewCategoryId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
              >
                <option value="">Uncategorized</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
              placeholder="Or paste an image link (https://...) to download & save permanently"
              className="flex-1 min-w-[220px] rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="button"
              disabled={Boolean(busyMessage) || !pasteUrl.trim()}
              onClick={() => void handleSavePastedUrl()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Save to Library
            </button>
          </div>

          <p className="text-[11px] text-slate-500">
            Tip: Right-click any food photo online &rarr;{" "}
            <strong>Copy Image</strong>, then click inside this box and press{" "}
            <strong>Ctrl+V / Cmd+V</strong> (or click{" "}
            <strong>Paste Image</strong>). It saves permanently in Firebase even
            if the website blocks link downloads.
          </p>

          {busyMessage && (
            <div className="rounded-lg bg-blue-50 border border-blue-200 px-3.5 py-2 text-xs text-blue-800 inline-flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              {busyMessage}
            </div>
          )}
          {actionError && (
            <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2">
              {actionError}
            </p>
          )}

          {showOnlineSearch && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={onlineQuery}
                  onChange={(e) => setOnlineQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void runOnlineSearch(onlineQuery);
                    }
                  }}
                  placeholder="Search Wikimedia Commons (e.g., Lasagna, Tacos, Fruit Platter)"
                  className="flex-1 min-w-[200px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <button
                  type="button"
                  disabled={searching}
                  onClick={() => void runOnlineSearch(onlineQuery)}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-60 cursor-pointer"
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
                  className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
                >
                  Google Images
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              {searchError && (
                <p className="text-xs text-amber-800">{searchError}</p>
              )}

              {onlineResults.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {onlineResults.map((photo) => (
                    <button
                      key={photo.id}
                      type="button"
                      disabled={Boolean(busyMessage)}
                      onClick={() => void handleSaveOnlinePhoto(photo)}
                      className="group relative rounded-lg overflow-hidden border-2 border-transparent hover:border-emerald-500 bg-slate-100 aspect-[4/3] disabled:opacity-50 cursor-pointer"
                      title={`Save "${photo.title}" to library`}
                    >
                      <img
                        src={photo.thumbUrl}
                        alt={photo.title}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute inset-x-0 bottom-0 bg-slate-900/70 text-white text-[10px] py-1 px-2 opacity-0 group-hover:opacity-100 transition-opacity truncate">
                        Save to Library
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Category Filter Tabs & Search */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("all")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium border cursor-pointer transition-colors ${
                  activeTab === "all"
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                }`}
              >
                All ({countForTab("all")})
              </button>

              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveTab(cat.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium border cursor-pointer transition-colors ${
                    activeTab === cat.id
                      ? "bg-rose-600 text-white border-rose-600"
                      : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  {cat.name} ({countForTab(cat.id)})
                </button>
              ))}

              <button
                type="button"
                onClick={() => setActiveTab("uncategorized")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium border cursor-pointer transition-colors ${
                  activeTab === "uncategorized"
                    ? "bg-amber-600 text-white border-amber-600"
                    : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                }`}
              >
                Uncategorized ({countForTab("uncategorized")})
              </button>
            </div>

            <div className="relative w-full sm:w-64 shrink-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                placeholder="Search saved photos..."
                className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
          </div>

          {loadError && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {loadError}
            </div>
          )}

          {loading ? (
            <p className="text-sm text-slate-500">Loading photo library...</p>
          ) : filteredImages.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-2">
              <FolderOpen className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm text-slate-500">
                {savedImages.length === 0
                  ? "No saved photos yet. Upload, paste, or search for your first photo above."
                  : "No photos match this category or search."}
              </p>
            </div>
          ) : (
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {filteredImages.map((img) => {
                const isEditing = editingId === img.id;
                const usedCount = usageCountById[img.id] || 0;
                const categoryName =
                  img.categoryId && categoryNameMap[img.categoryId]
                    ? categoryNameMap[img.categoryId]
                    : "Uncategorized";

                return (
                  <div
                    key={img.id}
                    className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm flex flex-col"
                  >
                    <button
                      type="button"
                      onClick={() => setZoomedImage(img)}
                      className="block w-full aspect-[4/3] bg-slate-100 overflow-hidden hover:opacity-95 transition-opacity cursor-pointer"
                      title="Click to view larger"
                    >
                      <img
                        src={img.dataUrl}
                        alt={img.label}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </button>

                    <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                      {isEditing ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={editLabel}
                            onChange={(e) => setEditLabel(e.target.value)}
                            className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
                          />
                          <select
                            value={editCategoryId}
                            onChange={(e) => setEditCategoryId(e.target.value)}
                            className="w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
                          >
                            <option value="">Uncategorized</option>
                            {categories.map((cat) => (
                              <option key={cat.id} value={cat.id}>
                                {cat.name}
                              </option>
                            ))}
                          </select>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleSaveEdit(img)}
                              className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-rose-700 cursor-pointer"
                            >
                              <Check className="w-3 h-3" />
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="rounded-md border border-slate-300 px-2 py-1 text-[11px] text-slate-600 hover:bg-slate-50 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="space-y-1">
                            <p
                              className="text-xs font-semibold text-slate-900 truncate"
                              title={img.label}
                            >
                              {img.label}
                            </p>
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-200 px-1.5 py-0.5 rounded">
                                {categoryName}
                              </span>
                              <span className="text-[10px] text-slate-400">
                                {SOURCE_LABELS[img.sourceType]}
                              </span>
                              {usedCount > 0 && (
                                <span className="text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 px-1.5 py-0.5 rounded">
                                  Used on {usedCount}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-end gap-1 pt-1 border-t border-slate-100">
                            <button
                              type="button"
                              onClick={() => startEdit(img)}
                              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                              title="Rename or move category"
                            >
                              <Pencil className="w-3 h-3" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => void deleteSavedImage(img)}
                              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-slate-500 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                              title="Delete from library"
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
        </section>
          </>
        )}
      </main>
    </>
  );
}
