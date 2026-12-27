/**
 * Public storefront Home page with an editorial hero banner & feast photo,
 * featured homemade dishes showcase, feature highlights, and a preview of
 * authentic homemade event photos linking to the dedicated `/gallery` page.
 */
import { useState } from "react";
import {
  ArrowRight,
  Calendar,
  Camera,
  ShieldCheck,
  Truck,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { useRealPhotos } from "../../../lib/realPhotos";
import {
  getShowcaseSlotDef,
  useShowcaseMedia,
} from "../../../lib/showcaseMedia";
import type { RealPhoto } from "../../../types/menu";
import type { ShowcaseSlotId } from "../../../types/showcase";
import ShowcaseImage from "../../shared/ShowcaseImage";

interface PublicHomeProps {
  onNavigate: (
    page: "home" | "menu" | "gallery" | "about" | "policies",
  ) => void;
}

const FEATURED_SLOT_IDS: ShowcaseSlotId[] = [
  "home-featured-1",
  "home-featured-2",
  "home-featured-3",
];

/** Landing page shown on the root route (`/`). */
export default function PublicHome({ onNavigate }: PublicHomeProps) {
  const { realPhotos } = useRealPhotos();
  const { showcaseMedia } = useShowcaseMedia();
  const [zoomed, setZoomed] = useState<RealPhoto | null>(null);
  const homeRealPreview = realPhotos.slice(0, 6);
  const heroSlot = getShowcaseSlotDef("home-hero");
  const heroSaved = showcaseMedia["home-hero"];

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
              title="Close photo"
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

      <main className="max-w-5xl mx-auto px-4 py-10 sm:py-12 space-y-14">
        {/* Hero Banner + Editorial Feast Photo */}
        <section className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="p-8 sm:p-12 text-center space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 border border-amber-200 px-3.5 py-1 text-xs font-medium text-amber-800">
              <UtensilsCrossed className="w-3.5 h-3.5" />
              Fresh Homemade Catering
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900">
              Delicious catering for your next family event or celebration.
            </h1>

            <p className="max-w-2xl mx-auto text-sm sm:text-base text-slate-600">
              Browse our live menu with transparent base and bulk-tier pricing,
              customize dietary &amp; spice preferences, and submit your order
              request in just a few clicks.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate("menu")}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-6 py-3 text-sm font-semibold text-white hover:bg-amber-700 transition-colors cursor-pointer"
              >
                View Menu &amp; Request Order
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate("gallery")}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4 text-rose-600" />
                View Photo Gallery
              </button>
            </div>
          </div>

          <div className="aspect-[16/9] sm:aspect-[21/9] bg-amber-50 overflow-hidden border-t border-slate-100">
            <ShowcaseImage
              src={heroSaved?.dataUrl}
              alt={heroSaved?.alt || heroSlot.defaultAlt}
              placeholderTitle={heroSaved?.title || heroSlot.defaultTitle}
              placeholderSubtitle={
                heroSaved?.subtitle || heroSlot.defaultSubtitle
              }
              loading="eager"
            />
          </div>
        </section>

        {/* Featured Food Showcase */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                Taste Our Favorites
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Traditional flavors prepared fresh in small batches for your
                guests.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("menu")}
              className="text-xs font-semibold text-amber-700 hover:text-amber-800 hover:underline cursor-pointer"
            >
              Explore Full Menu &rarr;
            </button>
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            {FEATURED_SLOT_IDS.map((slotId) => {
              const def = getShowcaseSlotDef(slotId);
              const saved = showcaseMedia[slotId];
              const title = saved?.title || def.defaultTitle;
              const subtitle = saved?.subtitle || def.defaultSubtitle;
              return (
                <div
                  key={slotId}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm"
                >
                  <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                    <ShowcaseImage
                      src={saved?.dataUrl}
                      alt={saved?.alt || def.defaultAlt}
                      placeholderTitle={title}
                    />
                  </div>
                  <div className="p-4 space-y-1">
                    <h3 className="text-sm font-semibold text-slate-900">
                      {title}
                    </h3>
                    <p className="text-xs text-slate-600">{subtitle}</p>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-400 text-right">
            Showcase photos can be uploaded or edited anytime in Admin → Photos
            → Showcase Photos.
          </p>
        </section>

        {/* Feature Highlights */}
        <section className="grid gap-6 md:grid-cols-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-2">
            <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <h2 className="text-base font-semibold text-slate-900">
              Bulk &amp; Tiered Pricing
            </h2>
            <p className="text-sm text-slate-600">
              Ordering for a larger group? Our menu automatically applies
              discounted unit prices when you reach bulk quantity tiers.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-2">
            <div className="h-10 w-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
              <Truck className="w-5 h-5" />
            </div>
            <h2 className="text-base font-semibold text-slate-900">
              Delivery or Pick-up
            </h2>
            <p className="text-sm text-slate-600">
              Choose convenient pick-up or scheduled delivery directly to your
              home, office, or event venue.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-2">
            <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h2 className="text-base font-semibold text-slate-900">
              Clear Order Policy
            </h2>
            <p className="text-sm text-slate-600">
              Every request is reviewed before acceptance. Clear rules cover
              deposits, bulk pricing, and when orders can be cancelled online.
            </p>
            <button
              type="button"
              onClick={() => onNavigate("policies")}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer pt-1"
            >
              Read Order Policies &rarr;
            </button>
          </div>
        </section>

        {/* Authentic Homemade Kitchen Gallery Preview (links to dedicated /gallery page) */}
        {homeRealPreview.length > 0 && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 border border-rose-200 px-3 py-1 text-xs font-medium text-rose-700">
                  <Camera className="w-3.5 h-3.5" />
                  Real Kitchen Photos
                </div>
                <h2 className="text-2xl font-bold text-slate-900">
                  Fresh From Our Kitchen
                </h2>
                <p className="text-sm text-slate-600">
                  Authentic photos of dishes we prepared for real family events
                  — no stock photos.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("gallery")}
                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 hover:text-rose-800 hover:underline cursor-pointer"
              >
                View All Photos ({realPhotos.length}) &rarr;
              </button>
            </div>

            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
              {homeRealPreview.map((photo) => (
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
                  <div className="p-3.5 space-y-0.5">
                    {photo.dishName && (
                      <p className="text-[11px] font-semibold text-amber-700">
                        {photo.dishName}
                      </p>
                    )}
                    <p className="text-xs text-slate-700 line-clamp-2">
                      {photo.caption}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  );
}
