/**
 * Admin Dashboard home page with live Firestore collection counts, primary
 * navigation cards, and a shortcut banner to the Owner's Guide.
 */
import { useEffect, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import {
  ArrowRight,
  BookOpen,
  ClipboardList,
  FolderOpen,
  Image as ImageIcon,
  Settings,
  ShoppingBasket,
  Store,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { db } from "../../../lib/firebase";
import type { Order } from "../../../types/order";
import RevenueSummary from "./RevenueSummary";

interface AdminHomeProps {
  onNavigate: (
    page:
      | "home"
      | "menu"
      | "photos"
      | "customers"
      | "orders"
      | "prep"
      | "contact"
      | "settings"
      | "guide",
  ) => void;
}

/** Landing view displayed after signing into `/admin`. */
export default function AdminHome({ onNavigate }: AdminHomeProps) {
  const [categoryCount, setCategoryCount] = useState(0);
  const [itemCount, setItemCount] = useState(0);
  const [customerCount, setCustomerCount] = useState(0);
  const [orders, setOrders] = useState<Order[]>([]);
  const orderCount = orders.length;

  // Subscribe to real-time document counts and live orders for the revenue summary.
  useEffect(() => {
    const unsubCategories = onSnapshot(collection(db, "categories"), (snap) => {
      setCategoryCount(snap.size);
    });
    const unsubItems = onSnapshot(collection(db, "menuItems"), (snap) => {
      setItemCount(snap.size);
    });
    const unsubCustomers = onSnapshot(collection(db, "customers"), (snap) => {
      setCustomerCount(snap.size);
    });
    const unsubOrders = onSnapshot(collection(db, "orders"), (snap) => {
      setOrders(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Order, "id">),
        })),
      );
    });

    return () => {
      unsubCategories();
      unsubItems();
      unsubCustomers();
      unsubOrders();
    };
  }, []);

  return (
    <main className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      <div>
        <h2 className="text-2xl font-semibold text-slate-900">
          Admin Dashboard
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Choose a section below to manage your catering business.
        </p>
      </div>

      {/* Live Summary KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-amber-50 text-amber-600">
              <FolderOpen className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                Categories
              </p>
              <p className="text-2xl font-semibold text-slate-900">
                {categoryCount}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-orange-50 text-orange-600">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                Menu Items
              </p>
              <p className="text-2xl font-semibold text-slate-900">
                {itemCount}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-blue-50 text-blue-600">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                Customers
              </p>
              <p className="text-2xl font-semibold text-slate-900">
                {customerCount}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-600">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                Orders
              </p>
              <p className="text-2xl font-semibold text-slate-900">
                {orderCount}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Primary Section Navigation Cards */}
      <section className="grid gap-6 md:grid-cols-3">
        <button
          onClick={() => onNavigate("menu")}
          className="text-left bg-white rounded-xl border border-slate-200 p-6 shadow-sm hover:border-amber-400 hover:shadow-md transition-all group cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 rounded-xl bg-amber-100 text-amber-700">
              <UtensilsCrossed className="w-6 h-6" />
            </div>
            <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-amber-600 group-hover:translate-x-1 transition-transform" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900">
            Menu Management
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            Add or edit categories, dishes, base prices, minimum quantities, and
            bulk tiers.
          </p>
        </button>

        <button
          onClick={() => onNavigate("customers")}
          className="text-left bg-white rounded-xl border border-slate-200 p-6 shadow-sm hover:border-blue-400 hover:shadow-md transition-all group cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 rounded-xl bg-blue-100 text-blue-700">
              <Users className="w-6 h-6" />
            </div>
            <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-transform" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900">
            Current Customers
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            Manage repeat customers, contact details, delivery addresses, and
            notes.
          </p>
        </button>

        <button
          onClick={() => onNavigate("orders")}
          className="text-left bg-white rounded-xl border border-slate-200 p-6 shadow-sm hover:border-emerald-400 hover:shadow-md transition-all group cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 rounded-xl bg-emerald-100 text-emerald-700">
              <ClipboardList className="w-6 h-6" />
            </div>
            <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-1 transition-transform" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900">Orders</h3>
          <p className="text-sm text-slate-500 mt-1">
            Track not yet accepted, accepted, in process, completed, and
            cancelled orders with auto-calculated totals.
          </p>
        </button>
      </section>

      {/* Settings Quick Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <button
          type="button"
          onClick={() => onNavigate("settings")}
          className="text-left bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:border-slate-500 hover:shadow-md transition-all flex items-center justify-between gap-4 group cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-slate-200 text-slate-800 shrink-0">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Settings &amp; Policy
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Fees, tax, payments, cancellation policy &amp; scheduled
                overrides.
              </p>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-slate-700 group-hover:translate-x-1 transition-transform shrink-0" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate("prep")}
          className="text-left bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:border-sky-400 hover:shadow-md transition-all flex items-center justify-between gap-4 group cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-sky-100 text-sky-700 shrink-0">
              <ShoppingBasket className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Prep &amp; Dates
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Shopping totals, delivery sheets, CSV export &amp; blackout
                dates.
              </p>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-sky-600 group-hover:translate-x-1 transition-transform shrink-0" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate("photos")}
          className="text-left bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:border-rose-400 hover:shadow-md transition-all flex items-center justify-between gap-4 group cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-rose-100 text-rose-700 shrink-0">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Photo Library
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Upload, paste, search, and organize saved dish photos by
                category.
              </p>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-rose-600 group-hover:translate-x-1 transition-transform shrink-0" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate("contact")}
          className="text-left bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:border-teal-400 hover:shadow-md transition-all flex items-center justify-between gap-4 group cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-teal-100 text-teal-700 shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Business Contact &amp; Pick-up Info
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Update public phone, email, pick-up area, and hours shown across
                the website and receipts.
              </p>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-teal-600 group-hover:translate-x-1 transition-transform shrink-0" />
        </button>
      </section>

      {/* Revenue & Order Summary */}
      <RevenueSummary orders={orders} />

      {/* Owner's Guide Shortcut Banner */}
      <button
        type="button"
        onClick={() => onNavigate("guide")}
        className="w-full text-left bg-violet-50/70 hover:bg-violet-50 rounded-xl border border-violet-200 p-5 flex items-center justify-between gap-4 transition-colors group cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-violet-100 text-violet-700 shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-violet-950">
              Owner&apos;s Guide — How Everything Works
            </h3>
            <p className="text-xs text-violet-800 mt-0.5">
              Step-by-step help for bulk price tiers, creating orders,
              discounts, payments, and printing PDF receipts.
            </p>
          </div>
        </div>
        <ArrowRight className="w-5 h-5 text-violet-500 group-hover:translate-x-1 transition-transform shrink-0" />
      </button>
    </main>
  );
}
