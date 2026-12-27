/**
 * Shared layout shell for the public catering storefront.
 * Renders the sticky top navigation bar (with live cart badge) and site footer around each page.
 */
import { useState, type ReactNode } from "react";
import {
  Camera,
  ClipboardList,
  Clock,
  Home,
  Info,
  Mail,
  MapPin,
  Phone,
  ShoppingBag,
  User as UserIcon,
  UtensilsCrossed,
} from "lucide-react";
import {
  getEffectiveOperations,
  getLocalTodayYmd,
} from "../../lib/scheduleOverrides";
import { toTelHref, useSiteSettings } from "../../lib/siteSettings";
import BrandLogo from "../shared/BrandLogo";

/** Valid page keys inside the public storefront. */
export type PublicPage =
  | "home"
  | "menu"
  | "gallery"
  | "checkout"
  | "about"
  | "policies"
  | "login"
  | "my-orders"
  | "profile";

interface PublicLayoutProps {
  /** Currently active public page. */
  publicPage: PublicPage;
  /** Total quantity of available items currently in the cart. */
  cartItemCount: number;
  /** Shows My Orders + My Profile when signed in, or Login when signed out. */
  isSignedIn: boolean;
  onNavigate: (page: PublicPage) => void;
  onAccountClick: () => void;
  onProfileClick: () => void;
  children: ReactNode;
}

/** Provides the storefront header navigation, content area, and footer. */
export default function PublicLayout({
  publicPage,
  cartItemCount,
  isSignedIn,
  onNavigate,
  onAccountClick,
  onProfileClick,
  children,
}: PublicLayoutProps) {
  const { businessInfo, operations, scheduleRules } = useSiteSettings();
  const [todayYmd] = useState(() => getLocalTodayYmd());
  const todayOps = getEffectiveOperations(operations, scheduleRules, todayYmd);
  const hasContact = Boolean(
    businessInfo.phone || businessInfo.email || businessInfo.pickupArea,
  );
  const bannerText =
    todayOps.announcementEnabled && todayOps.announcementMessage
      ? todayOps.announcementMessage
      : todayOps.pauseNewOrders
        ? "Online order requests are temporarily paused. Please check back soon or call us directly."
        : "";

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-amber-50/45 via-slate-50 to-slate-50 text-slate-900">
      {bannerText && (
        <div className="bg-gradient-to-r from-amber-600 via-amber-700 to-amber-600 text-white text-xs sm:text-sm font-medium text-center px-4 py-2 print:hidden shadow-xs">
          {bannerText}
        </div>
      )}
      <header className="bg-white/90 backdrop-blur-md border-b border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] sticky top-0 z-20 print:hidden">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate("home")}
            className="flex items-center gap-2 cursor-pointer shrink-0 hover:opacity-90 transition-opacity"
            title={businessInfo.businessName || "Local Catering"}
          >
            <BrandLogo
              name={businessInfo.businessName}
              logoDataUrl={businessInfo.logoDataUrl}
            />
          </button>

          <nav className="flex items-center gap-1 flex-wrap">
            <button
              type="button"
              onClick={() => onNavigate("home")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium cursor-pointer transition-all ${
                publicPage === "home"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:bg-amber-50 hover:text-slate-900"
              }`}
            >
              <Home className="w-4 h-4" />
              Home
            </button>
            <button
              type="button"
              onClick={() => onNavigate("menu")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium cursor-pointer transition-all ${
                publicPage === "menu"
                  ? "bg-amber-600 text-white shadow-xs"
                  : "text-slate-600 hover:bg-amber-50 hover:text-slate-900"
              }`}
            >
              <UtensilsCrossed className="w-4 h-4" />
              Menu
            </button>
            <button
              type="button"
              onClick={() => onNavigate("gallery")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium cursor-pointer transition-all ${
                publicPage === "gallery"
                  ? "bg-amber-600 text-white shadow-xs"
                  : "text-slate-600 hover:bg-amber-50 hover:text-slate-900"
              }`}
            >
              <Camera className="w-4 h-4" />
              Gallery
            </button>
            <button
              type="button"
              onClick={() => onNavigate("checkout")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium cursor-pointer transition-all ${
                publicPage === "checkout"
                  ? "bg-amber-600 text-white shadow-xs"
                  : "text-slate-600 hover:bg-amber-50 hover:text-slate-900"
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              Checkout
              {cartItemCount > 0 && (
                <span
                  className={`ml-0.5 rounded-full text-[11px] font-bold px-1.5 py-0.5 leading-none ${
                    publicPage === "checkout"
                      ? "bg-white text-amber-700"
                      : "bg-amber-600 text-white"
                  }`}
                >
                  {cartItemCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onNavigate("about")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium cursor-pointer transition-all ${
                publicPage === "about"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:bg-amber-50 hover:text-slate-900"
              }`}
            >
              <Info className="w-4 h-4" />
              About
            </button>
            {isSignedIn ? (
              <>
                <button
                  type="button"
                  onClick={onAccountClick}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium cursor-pointer transition-all ${
                    publicPage === "my-orders"
                      ? "bg-slate-900 text-white shadow-xs"
                      : "text-slate-600 hover:bg-amber-50 hover:text-slate-900"
                  }`}
                >
                  <ClipboardList className="w-4 h-4" />
                  My Orders
                </button>
                <button
                  type="button"
                  onClick={onProfileClick}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium cursor-pointer transition-all ${
                    publicPage === "profile"
                      ? "bg-slate-900 text-white shadow-xs"
                      : "text-slate-600 hover:bg-amber-50 hover:text-slate-900"
                  }`}
                >
                  <UserIcon className="w-4 h-4" />
                  My Profile
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onAccountClick}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium cursor-pointer transition-all ${
                  publicPage === "login"
                    ? "bg-slate-900 text-white shadow-xs"
                    : "text-slate-700 bg-slate-100 hover:bg-slate-200"
                }`}
              >
                <UserIcon className="w-4 h-4" />
                Login
              </button>
            )}
          </nav>
        </div>
      </header>

      <div className="flex-1">{children}</div>

      <footer className="bg-white border-t border-slate-200/90 mt-14 print:hidden">
        <div className="max-w-6xl mx-auto px-4 py-8 space-y-5 text-xs text-slate-500">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => onNavigate("home")}
              className="flex items-center gap-2 self-start cursor-pointer hover:opacity-90 transition-opacity"
              title={businessInfo.businessName || "Local Catering"}
            >
              <BrandLogo
                name={businessInfo.businessName}
                logoDataUrl={businessInfo.logoDataUrl}
                size="sm"
              />
            </button>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-slate-600 font-medium">
              <button
                type="button"
                onClick={() => onNavigate("home")}
                className="hover:text-amber-700 cursor-pointer transition-colors"
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => onNavigate("menu")}
                className="hover:text-amber-700 cursor-pointer transition-colors"
              >
                Menu
              </button>
              <button
                type="button"
                onClick={() => onNavigate("gallery")}
                className="hover:text-amber-700 cursor-pointer transition-colors"
              >
                Gallery
              </button>
              <button
                type="button"
                onClick={() => onNavigate("about")}
                className="hover:text-amber-700 cursor-pointer transition-colors"
              >
                About
              </button>
              <button
                type="button"
                onClick={() => onNavigate("policies")}
                className="hover:text-amber-700 underline underline-offset-2 cursor-pointer transition-colors"
              >
                Order &amp; Cancellation Policies
              </button>
            </div>
          </div>

          {hasContact && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-slate-600 border-t border-slate-100 pt-4">
              {businessInfo.phone && (
                <a
                  href={toTelHref(businessInfo.phone)}
                  className="inline-flex items-center gap-1.5 hover:text-slate-900 hover:underline font-medium"
                >
                  <Phone className="w-3.5 h-3.5 text-amber-600" />
                  {businessInfo.phone}
                </a>
              )}
              {businessInfo.email && (
                <a
                  href={`mailto:${businessInfo.email}`}
                  className="inline-flex items-center gap-1.5 hover:text-slate-900 hover:underline font-medium"
                >
                  <Mail className="w-3.5 h-3.5 text-amber-600" />
                  {businessInfo.email}
                </a>
              )}
              {businessInfo.pickupArea && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  Pick-up: {businessInfo.pickupArea}
                </span>
              )}
              {businessInfo.hours && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  {businessInfo.hours}
                </span>
              )}
            </div>
          )}

          <p className="text-[11px] text-slate-400 border-t border-slate-100 pt-4">
            &copy; {todayYmd.slice(0, 4)}{" "}
            {businessInfo.businessName || "Local Catering"}. Fresh homemade
            catering prepared in small batches for your special events.
          </p>
        </div>
      </footer>
    </div>
  );
}
