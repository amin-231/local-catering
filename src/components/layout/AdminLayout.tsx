/**
 * Shared layout shell for the admin portal.
 * Renders the sticky navigation header (hidden during receipt printing) and wraps the active admin page.
 */
import type { ReactNode } from "react";
import { signOut } from "firebase/auth";
import {
  BookOpen,
  ClipboardList,
  Home,
  Image as ImageIcon,
  LogOut,
  Settings,
  ShoppingBasket,
  Store,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { auth } from "../../lib/firebase";
import { useSiteSettings } from "../../lib/siteSettings";
import BrandLogo from "../shared/BrandLogo";

/** Valid section keys inside the admin portal. */
export type AdminPage =
  | "home"
  | "menu"
  | "photos"
  | "customers"
  | "orders"
  | "prep"
  | "contact"
  | "settings"
  | "guide";

interface AdminLayoutProps {
  /** Currently active admin tab. */
  adminPage: AdminPage;
  /** Switches between admin tabs. */
  onNavigate: (page: AdminPage) => void;
  /** Navigates back to the public storefront. */
  onGoToPublicSite: () => void;
  children: ReactNode;
}

/** Provides the top admin navbar, public-site shortcut, and sign-out button. */
export default function AdminLayout({
  adminPage,
  onNavigate,
  onGoToPublicSite,
  children,
}: AdminLayoutProps) {
  const { businessInfo } = useSiteSettings();
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20 print:hidden">
        <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 shrink-0">
            <BrandLogo
              name={businessInfo.businessName}
              logoDataUrl={businessInfo.logoDataUrl}
              size="sm"
            />
            <span className="text-[11px] font-semibold uppercase tracking-wide rounded-full bg-amber-100 text-amber-800 px-2 py-0.5">
              Admin
            </span>
          </div>

          <nav className="flex items-center gap-1 flex-wrap">
            <button
              onClick={() => onNavigate("home")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium cursor-pointer transition-colors ${
                adminPage === "home"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Home className="w-4 h-4" />
              Home
            </button>
            <button
              onClick={() => onNavigate("menu")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium cursor-pointer transition-colors ${
                adminPage === "menu"
                  ? "bg-amber-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <UtensilsCrossed className="w-4 h-4" />
              Menu
            </button>
            <button
              onClick={() => onNavigate("photos")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium cursor-pointer transition-colors ${
                adminPage === "photos"
                  ? "bg-rose-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <ImageIcon className="w-4 h-4" />
              Photos
            </button>
            <button
              onClick={() => onNavigate("customers")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium cursor-pointer transition-colors ${
                adminPage === "customers"
                  ? "bg-blue-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Users className="w-4 h-4" />
              Customers
            </button>
            <button
              onClick={() => onNavigate("orders")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium cursor-pointer transition-colors ${
                adminPage === "orders"
                  ? "bg-emerald-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <ClipboardList className="w-4 h-4" />
              Orders
            </button>
            <button
              onClick={() => onNavigate("prep")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium cursor-pointer transition-colors ${
                adminPage === "prep"
                  ? "bg-sky-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <ShoppingBasket className="w-4 h-4" />
              Prep &amp; Dates
            </button>
            <button
              onClick={() => onNavigate("contact")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium cursor-pointer transition-colors ${
                adminPage === "contact"
                  ? "bg-teal-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Store className="w-4 h-4" />
              Contact
            </button>
            <button
              onClick={() => onNavigate("settings")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium cursor-pointer transition-colors ${
                adminPage === "settings"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Settings className="w-4 h-4" />
              Settings
            </button>
            <button
              onClick={() => onNavigate("guide")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium cursor-pointer transition-colors ${
                adminPage === "guide"
                  ? "bg-violet-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <BookOpen className="w-4 h-4" />
              Guide
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={onGoToPublicSite}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Public Site
            </button>
            <button
              onClick={() => signOut(auth)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {children}
    </div>
  );
}
