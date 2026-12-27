/**
 * @fileoverview Dedicated public photo gallery showcasing authentic homemade
 * catering photos uploaded by the kitchen in the `realPhotos` collection
 * (never stock or internet-copied images).
 */
import { useMemo, useState } from "react";
import { ArrowRight, Camera, Search, X } from "lucide-react";
import { useRealPhotos } from "../../../lib/realPhotos";
import type { RealPhoto } from "../../../types/menu";

interface PublicGalleryProps {
  /** Navigates to another public storefront page. */
  onNavigate: (page: "home" | "menu" | "gallery" | "about" | "policies") => void;
}

/** Public `/gallery` page displaying real event & kitchen photography with search and lightbox zoom. */
export default function PublicGallery({ onNavigate }: PublicGalleryProps) {
  const { realPhotos, loading } = useRealPhotos();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDish, setSelectedDish] = useState("all");
  const [zoomed, setZoomed] = useState<RealPhoto | null>(null);

  const dishOptions = useMemo(() => {
    const names = new Set<string>();
    for (const p of realPhotos) {
      const clean = p.dishName?.trim();
      if (clean) names.add(clean);
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [realPhotos]);

  const filteredPhotos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return realPhotos.filter((photo) => {
      if (
        selectedDish !== "all" &&
        (photo.dishName || "").trim().toLowerCase() !==
          selectedDish.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        photo.caption.toLowerCase().includes(q) ||
        (photo.dishName || "").toLowerCase().includes(q)
      );
    });
  }, [realPhotos, searchQuery, selectedDish]);

  return (
    <>
      {zoomed && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/85 flex items-center justify-center p-4"
          onClick={() => setZoomed(null)}
        >
          <div
            className="relative max-w-2xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomed(null)}
              className="absolute top-3 right-3 rounded-full bg-white/90 p-1.5 text-slate-700 hover:bg-white shadow cursor-pointer"
              title="Close photo"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={zoomed.dataUrl}
              alt={zoomed.caption}
              className="w-full max-h-[75vh] object-contain bg-slate-100"
            />
            <div className="px-5 py-3.5 border-t border-slate-100 space-y-0.5">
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

      <main className="max-w-5xl mx-auto px-4 py-10 space-y-8">
        {/* Header */}
        <section className="bg-gradient-to-br from-rose-50/70 via-white to-amber-50/45 rounded-3xl border border-slate-200 p-7 sm:p-10 shadow-sm text-center space-y-3">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 border border-rose-200 px-3.5 py-1 text-xs font-medium text-rose-700">
            <Camera className="w-3.5 h-3.5" />
            Authentic Kitchen Gallery
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900">
            Real Food From Our Kitchen
          </h1>
          <p className="max-w-2xl mx-auto text-sm text-slate-600 leading-relaxed">
            Every photo on this page was taken right in our kitchen for real
            family celebrations, gatherings, and catering orders — never stock
            or borrowed images.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => onNavigate("menu")}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 transition-colors cursor-pointer"
            >
              Browse Full Menu
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Search & Dish Tag Filter */}
        {realPhotos.length > 0 && (
          <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search photos by dish name or caption..."
                className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-9 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-2 p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                  title="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {dishOptions.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedDish("all")}
                  className={`rounded-full px-3 py-1 text-xs font-medium border cursor-pointer transition-colors ${
                    selectedDish === "all"
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  All ({realPhotos.length})
                </button>
                {dishOptions.map((dish) => (
                  <button
                    key={dish}
                    type="button"
                    onClick={() => setSelectedDish(dish)}
                    className={`rounded-full px-3 py-1 text-xs font-medium border cursor-pointer transition-colors ${
                      selectedDish === dish
                        ? "bg-rose-600 text-white border-rose-600"
                        : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {dish}
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Photo Grid */}
        {loading ? (
          <p className="text-center text-sm text-slate-500 py-10">
            Loading kitchen photos...
          </p>
        ) : realPhotos.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-3">
            <Camera className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-medium text-slate-700">
              Our real event gallery is coming soon!
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Photos uploaded from our kitchen in{" "}
              <strong>Admin → Photos → Real Photos</strong> will appear here
              automatically.
            </p>
          </div>
        ) : filteredPhotos.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-3">
            <p className="text-sm text-slate-500">
              No kitchen photos match your search.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedDish("all");
              }}
              className="rounded-lg border border-slate-300 bg-white px-4 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
            {filteredPhotos.map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setZoomed(photo)}
                className="group text-left bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-all cursor-pointer"
              >
                <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                  <img
                    src={photo.dataUrl}
                    alt={photo.caption}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                <div className="p-4 space-y-1">
                  {photo.dishName && (
                    <p className="text-[11px] font-semibold text-amber-700">
                      {photo.dishName}
                    </p>
                  )}
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {photo.caption}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
