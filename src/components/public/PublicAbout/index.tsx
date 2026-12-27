/**
 * Public About page describing the home-run family catering kitchen, values,
 * ordering steps, dynamic cancellation policy summary, and contact details.
 */
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Clock,
  Flame,
  Heart,
  Leaf,
  Mail,
  MapPin,
  Phone,
  Sparkles,
} from "lucide-react";
import {
  getShowcaseSlotDef,
  useShowcaseMedia,
} from "../../../lib/showcaseMedia";
import { toTelHref, useSiteSettings } from "../../../lib/siteSettings";
import ShowcaseImage from "../../shared/ShowcaseImage";

interface PublicAboutProps {
  onNavigate: (
    page: "home" | "menu" | "gallery" | "about" | "policies",
  ) => void;
}

const KITCHEN_VALUES = [
  {
    icon: Flame,
    bg: "bg-amber-100",
    color: "text-amber-700",
    title: "Fresh & Small-Batch",
    description:
      "We never cook from frozen bases. Every tray, appetizer, and sauce is prepared fresh to order with quality ingredients right before your event.",
  },
  {
    icon: Leaf,
    bg: "bg-emerald-100",
    color: "text-emerald-700",
    title: "Tailored for Every Guest",
    description:
      "Need vegan, gluten-free, mild, or extra-spicy dishes? Pick from each item’s approved dietary options and customize heat levels when ordering.",
  },
  {
    icon: Sparkles,
    bg: "bg-rose-100",
    color: "text-rose-700",
    title: "Personal Family Care",
    description:
      "When you order with us, you speak directly with the family cooking your food — clear pricing, honest communication, and pride in every dish.",
  },
];

const OCCASIONS = [
  "Family Birthdays & Anniversaries",
  "Community & Religious Gatherings",
  "Holiday Parties & Celebrations",
  "Office Lunches & Team Events",
  "Housewarmings & Baby Showers",
  "Weekend Dinner Parties",
];

/** Renders the editorial family-kitchen story, values, ordering steps, and contact info. */
export default function PublicAbout({ onNavigate }: PublicAboutProps) {
  const { businessInfo, policy } = useSiteSettings();
  const { showcaseMedia } = useShowcaseMedia();
  const aboutHeroDef = getShowcaseSlotDef("about-hero");
  const aboutHeroSaved = showcaseMedia["about-hero"];
  const aboutStoryDef = getShowcaseSlotDef("about-story");
  const aboutStorySaved = showcaseMedia["about-story"];
  const hasContact = Boolean(
    businessInfo.phone ||
      businessInfo.email ||
      businessInfo.pickupArea ||
      businessInfo.hours,
  );

  return (
    <main className="max-w-5xl mx-auto px-4 py-10 sm:py-12 space-y-12">
      {/* Hero Story Card */}
      <section className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="p-8 sm:p-12 text-center space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 border border-amber-200 px-3.5 py-1 text-xs font-medium text-amber-800">
            <Heart className="w-3.5 h-3.5 text-amber-600" />
            Home-Run Family Kitchen
          </div>

          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900">
            Fresh homemade food, prepared with care for every gathering.
          </h1>

          <p className="max-w-2xl mx-auto text-sm sm:text-base text-slate-600 leading-relaxed">
            What started as cooking for family festivals and friends has grown
            into a warm, home-run catering kitchen sharing traditional recipes,
            freshly tempered spices, and heartfelt hospitality with our
            community.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate("menu")}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-6 py-3 text-sm font-semibold text-white hover:bg-amber-700 transition-colors cursor-pointer"
            >
              Explore the Menu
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
            src={aboutHeroSaved?.dataUrl}
            alt={aboutHeroSaved?.alt || aboutHeroDef.defaultAlt}
            placeholderTitle={aboutHeroSaved?.title || aboutHeroDef.defaultTitle}
            placeholderSubtitle={
              aboutHeroSaved?.subtitle || aboutHeroDef.defaultSubtitle
            }
            loading="eager"
          />
        </div>
      </section>

      {/* Our Story Split Section */}
      <section className="grid gap-8 md:grid-cols-2 items-center">
        <div className="space-y-4">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-medium text-emerald-700">
            Our Story &amp; Kitchen
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Real home cooking, thoughtfully scaled for your guests.
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Every celebration deserves food that tastes like it came straight
            from a loving family kitchen. We keep our orders intentionally
            personal so every platter, appetizer, main dish, and homemade side
            gets the time and attention it deserves.
          </p>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Because we cook from home in small batches, we kindly ask for
            advance notice on catering requests so we can source fresh produce
            and plan every detail around your pick-up or delivery time.
          </p>
        </div>

        <div className="space-y-2">
          <div className="rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-sm">
            <div className="aspect-[4/3] bg-amber-50 overflow-hidden">
              <ShowcaseImage
                src={aboutStorySaved?.dataUrl}
                alt={aboutStorySaved?.alt || aboutStoryDef.defaultAlt}
                placeholderTitle={
                  aboutStorySaved?.title || aboutStoryDef.defaultTitle
                }
                placeholderSubtitle={
                  aboutStorySaved?.subtitle || aboutStoryDef.defaultSubtitle
                }
              />
            </div>
          </div>
          <p className="text-[11px] text-slate-400 text-right px-1">
            Visit our Gallery for real photos from recent catering events.
          </p>
        </div>
      </section>

      {/* What We Stand For */}
      <section className="space-y-5">
        <div className="text-center max-w-xl mx-auto space-y-1.5">
          <h2 className="text-2xl font-bold text-slate-900">
            What We Care About Most
          </h2>
          <p className="text-sm text-slate-600">
            Simple principles behind every tray we pack and every celebration we
            serve.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {KITCHEN_VALUES.map((value) => {
            const Icon = value.icon;
            return (
              <div
                key={value.title}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-2.5"
              >
                <div
                  className={`h-10 w-10 rounded-xl ${value.bg} ${value.color} flex items-center justify-center`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold text-slate-900">
                  {value.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {value.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How Ordering Works */}
      <section className="bg-white rounded-3xl border border-slate-200 p-7 sm:p-9 shadow-sm space-y-6">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold text-slate-900">
            How Ordering Works
          </h2>
          <p className="text-sm text-slate-600">
            Three simple steps from browsing the menu to enjoying fresh food at
            your event.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-5 space-y-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-amber-600 text-white text-xs font-bold">
              1
            </span>
            <h3 className="text-sm font-semibold text-slate-900">
              Pick Your Dishes
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Browse the live menu, choose quantities (with automatic bulk-tier
              discounts), set dietary &amp; spice preferences, and send your
              request.
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-5 space-y-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-amber-600 text-white text-xs font-bold">
              2
            </span>
            <h3 className="text-sm font-semibold text-slate-900">
              We Confirm With You
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              We personally review your request and confirm kitchen
              availability, final total, pick-up or delivery window, and any
              deposit details.
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-5 space-y-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-amber-600 text-white text-xs font-bold">
              3
            </span>
            <h3 className="text-sm font-semibold text-slate-900">
              Clear Changes &amp; Policy
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {policy.cancelMode === "call_only" ? (
                <>
                  Please call us directly to cancel or make changes to any
                  order. See our{" "}
                  <strong>Order, Cancellation &amp; Refund Policies</strong> for
                  every scenario.
                </>
              ) : policy.cancelMode === "hybrid" ? (
                <>
                  Eligible orders (under ${policy.maxSelfCancelTotal.toFixed(0)}
                  , at least {policy.minHoursBeforeEventForSelfCancel} hours
                  ahead, and before groceries are purchased) can be{" "}
                  <strong>cancelled immediately</strong> while pending, or sent
                  as a <strong>Cancellation Request</strong> for our approval
                  once accepted. Otherwise, please call us directly.
                </>
              ) : (
                <>
                  Eligible orders (under ${policy.maxSelfCancelTotal.toFixed(0)}{" "}
                  and at least {policy.minHoursBeforeEventForSelfCancel} hours
                  ahead) can be{" "}
                  <strong>cancelled online only before we accept</strong> the
                  order. Once accepted, please call us directly for changes.
                </>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* Occasions & Contact Info */}
      <section className="grid gap-6 md:grid-cols-2">
        <div className="bg-amber-50/70 rounded-3xl border border-amber-200/80 p-7 space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Perfect For Gatherings Like
          </h2>
          <ul className="grid gap-2.5 sm:grid-cols-2 text-sm text-slate-700">
            {OCCASIONS.map((occasion) => (
              <li key={occasion} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{occasion}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-7 shadow-sm flex flex-col justify-between gap-5">
          {hasContact ? (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900">
                Contact &amp; Pick-up Info
              </h2>
              <div className="grid gap-3 text-sm text-slate-700">
                {businessInfo.phone && (
                  <a
                    href={toTelHref(businessInfo.phone)}
                    className="inline-flex items-center gap-2.5 text-teal-700 hover:underline font-medium"
                  >
                    <Phone className="w-4 h-4 shrink-0" />
                    {businessInfo.phone}
                  </a>
                )}
                {businessInfo.email && (
                  <a
                    href={`mailto:${businessInfo.email}`}
                    className="inline-flex items-center gap-2.5 text-teal-700 hover:underline font-medium"
                  >
                    <Mail className="w-4 h-4 shrink-0" />
                    {businessInfo.email}
                  </a>
                )}
                {businessInfo.pickupArea && (
                  <p className="inline-flex items-center gap-2.5">
                    <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                    Pick-up Area: {businessInfo.pickupArea}
                  </p>
                )}
                {businessInfo.hours && (
                  <p className="inline-flex items-center gap-2.5">
                    <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                    {businessInfo.hours}
                  </p>
                )}
              </div>
              {businessInfo.note && (
                <p className="text-xs text-slate-500 border-t border-slate-100 pt-3">
                  {businessInfo.note}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-slate-900">
                Ready to Plan Your Event?
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Explore our live catering menu to build your request, or review
                our policies anytime before placing an order.
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate("menu")}
              className="inline-flex items-center justify-center rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 transition-colors cursor-pointer"
            >
              Browse Menu
            </button>
            <button
              type="button"
              onClick={() => onNavigate("policies")}
              className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Read Full Order Policies
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
