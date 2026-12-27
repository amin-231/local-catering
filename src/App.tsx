/**
 * Root application shell managing authentication state, `react-router-dom`
 * routing across public storefront (`/`, `/menu`, `/checkout`, `/about`,
 * `/policies`, `/login`, `/my-orders`, `/profile`) and admin portal (`/admin/*`),
 * live menu subscriptions, `localStorage`-persisted cart state, and `SiteSettingsProvider`.
 */
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { isAdminEmail } from "./lib/constants";
import { auth, db } from "./lib/firebase";
import { calculateTieredPricing } from "./lib/pricing";
import { SiteSettingsProvider } from "./lib/siteSettingsContext";
import { clearLocalCustomerPrefs } from "./lib/spiceAndPrefs";
import type { Category, MenuItem } from "./types/menu";
import type { Order, OrderItem } from "./types/order";
import AdminLayout, { type AdminPage } from "./components/layout/AdminLayout";
import PublicLayout, {
  type PublicPage,
} from "./components/layout/PublicLayout";
import PublicHome from "./components/public/PublicHome";

// Lazy-load admin routes so public customers never download admin portal code.
const Login = lazy(() => import("./components/admin/Login"));
const AdminHome = lazy(() => import("./components/admin/AdminHome"));
const AdminGuide = lazy(() => import("./components/admin/AdminGuide"));
const BusinessSettings = lazy(
  () => import("./components/admin/BusinessSettings"),
);
const OperationsSettingsPage = lazy(
  () => import("./components/admin/OperationsSettings"),
);
const MenuAdmin = lazy(() => import("./components/admin/MenuAdmin"));
const ImagesAdmin = lazy(() => import("./components/admin/ImagesAdmin"));
const CustomersAdmin = lazy(() => import("./components/admin/CustomersAdmin"));
const OrdersAdmin = lazy(() => import("./components/admin/OrdersAdmin"));
const PrepAdmin = lazy(() => import("./components/admin/PrepAdmin"));

// Lazy-load secondary storefront routes so the landing page loads fast on mobile.
const PublicMenu = lazy(() => import("./components/public/PublicMenu"));
const PublicGallery = lazy(() => import("./components/public/PublicGallery"));
const PublicCheckout = lazy(() => import("./components/public/PublicCheckout"));
const PublicAbout = lazy(() => import("./components/public/PublicAbout"));
const PublicPolicies = lazy(() => import("./components/public/PublicPolicies"));
const CustomerLogin = lazy(() => import("./components/public/CustomerLogin"));
const CustomerOrders = lazy(() => import("./components/public/CustomerOrders"));
const CustomerProfile = lazy(
  () => import("./components/public/CustomerProfile"),
);

/** Lightweight fallback displayed while a lazy route chunk downloads. */
function PageLoader() {
  return (
    <div className="min-h-[40vh] flex items-center justify-center text-slate-500 text-sm">
      Loading...
    </div>
  );
}

const CART_STORAGE_KEY = "lc_cart_v1";

const PUBLIC_PAGE_PATHS: Record<PublicPage, string> = {
  home: "/",
  menu: "/menu",
  gallery: "/gallery",
  checkout: "/checkout",
  about: "/about",
  policies: "/policies",
  login: "/login",
  "my-orders": "/my-orders",
  profile: "/profile",
};

const ADMIN_PAGE_PATHS: Record<AdminPage, string> = {
  home: "/admin",
  menu: "/admin/menu",
  photos: "/admin/photos",
  customers: "/admin/customers",
  orders: "/admin/orders",
  prep: "/admin/prep",
  contact: "/admin/contact",
  settings: "/admin/settings",
  guide: "/admin/guide",
};

const pathnameToPublicPage = (pathname: string): PublicPage => {
  const clean = pathname.replace(/\/+$/, "") || "/";
  const found = Object.entries(PUBLIC_PAGE_PATHS).find(
    ([, path]) => path === clean,
  );
  return (found?.[0] as PublicPage) || "home";
};

const pathnameToAdminPage = (pathname: string): AdminPage => {
  const clean = pathname.replace(/\/+$/, "") || "/admin";
  const found = Object.entries(ADMIN_PAGE_PATHS).find(
    ([, path]) => path === clean,
  );
  return (found?.[0] as AdminPage) || "home";
};

const loadStoredCart = (): Record<string, number> => {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const cleaned: Record<string, number> = {};
    for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof val === "number" && Number.isFinite(val) && val > 0) {
        cleaned[key] = Math.floor(val);
      }
    }
    return cleaned;
  } catch {
    return {};
  }
};

/** Scrolls smoothly to the top whenever the route pathname changes. */
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  return null;
}

/** Wraps CustomersAdmin to read/clear the `?customer=` query parameter. */
function CustomersRoute() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const focusedCustomerId = searchParams.get("customer");

  return (
    <CustomersAdmin
      focusedCustomerId={focusedCustomerId}
      onClearFocusedCustomer={() => setSearchParams({})}
      onViewOrder={(orderNumber) =>
        navigate(`/admin/orders?order=${encodeURIComponent(orderNumber)}`)
      }
    />
  );
}

/** Wraps OrdersAdmin to read/clear the `?order=` query parameter. */
function OrdersRoute() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const focusedOrderNumber = searchParams.get("order");

  return (
    <OrdersAdmin
      focusedOrderNumber={focusedOrderNumber}
      onClearFocusedOrder={() => setSearchParams({})}
      onViewCustomer={(customerId) =>
        navigate(`/admin/customers?customer=${encodeURIComponent(customerId)}`)
      }
    />
  );
}

function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const isAdminRoute = location.pathname.startsWith("/admin");

  const [user, setUser] = useState<User | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  // Remembers if login was triggered from Checkout so the user returns straight there after signing in.
  const [returnToCheckoutAfterLogin, setReturnToCheckoutAfterLogin] =
    useState(false);

  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  // Cart maps menu item document ID -> selected quantity, persisted across reloads.
  const [cart, setCart] = useState<Record<string, number>>(loadStoredCart);

  // Persist cart changes to localStorage so refreshes don't wipe selections.
  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota or private-browsing errors.
    }
  }, [cart]);

  // Subscribe to Firebase Auth session changes.
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (!currentUser) {
        clearLocalCustomerPrefs();
      }
      setUser(currentUser);
      setCheckingAuth(false);
    });
    return () => unsubscribe();
  }, []);

  // Subscribe to live public menu categories and available menu items.
  useEffect(() => {
    const unsubCategories = onSnapshot(
      query(collection(db, "categories"), orderBy("displayOrder", "asc")),
      (snap) => {
        setCategories(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Category, "id">),
          })),
        );
      },
    );

    const unsubItems = onSnapshot(
      query(collection(db, "menuItems"), orderBy("name", "asc")),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<MenuItem, "id">),
        }));
        setMenuItems(list.filter((item) => item.isAvailable));
      },
    );

    return () => {
      unsubCategories();
      unsubItems();
    };
  }, []);

  const navigatePublic = (page: PublicPage) => {
    navigate(PUBLIC_PAGE_PATHS[page]);
  };

  const navigateAdmin = (page: AdminPage) => {
    navigate(ADMIN_PAGE_PATHS[page]);
  };

  /**
   * Updates an item's cart quantity while enforcing removal (`<= 0`) and
   * clamping to the item's configured `minQuantity` / `maxQuantity` bounds.
   */
  const updateCartQty = (item: MenuItem, nextQty: number) => {
    const minQty =
      item.minQuantity && item.minQuantity > 0 ? item.minQuantity : 1;
    const maxQty =
      item.maxQuantity && item.maxQuantity > 0 ? item.maxQuantity : undefined;

    setCart((prev) => {
      const updated = { ...prev };
      if (nextQty <= 0) {
        delete updated[item.id];
      } else if (nextQty < minQty) {
        updated[item.id] = minQty;
      } else if (maxQty !== undefined && nextQty > maxQty) {
        updated[item.id] = maxQty;
      } else {
        updated[item.id] = nextQty;
      }
      return updated;
    });
  };

  // Convert raw cart map into priced OrderItem snapshots, dropping hidden/deleted items
  // and clamping stale localStorage quantities against live min/max bounds.
  const cartOrderItems: OrderItem[] = useMemo(() => {
    return Object.entries(cart)
      .map(([menuItemId, rawQty]): OrderItem | null => {
        const item = menuItems.find((m) => m.id === menuItemId);
        if (!item) return null;
        const minQty =
          item.minQuantity && item.minQuantity > 0 ? item.minQuantity : 1;
        const maxQty =
          item.maxQuantity && item.maxQuantity > 0
            ? item.maxQuantity
            : undefined;
        const quantity =
          maxQty !== undefined
            ? Math.min(Math.max(rawQty, minQty), maxQty)
            : Math.max(rawQty, minQty);
        const basePrice = item.price ?? 0;
        const pricing = calculateTieredPricing(item, quantity);
        return {
          menuItemId: item.id,
          name: item.name,
          quantity,
          priceUnit: item.priceUnit || "per tray",
          basePrice,
          appliedUnitPrice: pricing.effectiveUnitPrice,
          tierBreakdown: pricing.breakdown,
          tierSavings: pricing.savings,
          ...(item.isTaxable ? { isTaxable: true } : {}),
          lineTotal: pricing.total,
        };
      })
      .filter((x): x is OrderItem => x !== null);
  }, [cart, menuItems]);

  // Count only items still available in `menuItems` so the header badge matches Checkout.
  const cartItemCount = useMemo(
    () => cartOrderItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartOrderItems],
  );

  /** Re-adds all currently available items from a previous order to the cart and opens Checkout. */
  const handleReorder = (order: Order) => {
    const nextCart: Record<string, number> = { ...cart };
    let addedCount = 0;
    const skippedNames: string[] = [];

    for (const orderItem of order.items) {
      const liveItem = menuItems.find((m) => m.id === orderItem.menuItemId);
      if (!liveItem) {
        skippedNames.push(orderItem.name);
        continue;
      }
      const minQty =
        liveItem.minQuantity && liveItem.minQuantity > 0
          ? liveItem.minQuantity
          : 1;
      const maxQty =
        liveItem.maxQuantity && liveItem.maxQuantity > 0
          ? liveItem.maxQuantity
          : undefined;
      const desired = Math.max(orderItem.quantity, minQty);
      nextCart[liveItem.id] =
        maxQty !== undefined ? Math.min(desired, maxQty) : desired;
      addedCount += 1;
    }

    if (addedCount === 0) {
      alert(
        "None of the dishes from that order are currently available on the menu.",
      );
      return;
    }

    setCart(nextCart);
    if (skippedNames.length > 0) {
      alert(
        `Added ${addedCount} available ${addedCount === 1 ? "dish" : "dishes"} to your cart.\n\nSkipped unavailable items: ${skippedNames.join(", ")}`,
      );
    }
    navigate("/checkout");
  };

  // --- Admin routes (`/admin/*`) ---
  if (isAdminRoute) {
    if (checkingAuth) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500 text-sm">
          Loading...
        </div>
      );
    }

    if (!user) {
      return (
        <Suspense fallback={<PageLoader />}>
          <Login />
        </Suspense>
      );
    }

    if (!isAdminEmail(user.email)) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
          <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-sm space-y-4">
            <h1 className="text-xl font-bold text-slate-900">Access Denied</h1>
            <p className="text-sm text-slate-600">
              You are signed in as <strong>{user.email}</strong>, which does not
              have admin access to Local Catering.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate("/")}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 cursor-pointer"
              >
                Go to Public Site
              </button>
              <button
                type="button"
                onClick={() => signOut(auth)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      );
    }

    const activeAdminPage = pathnameToAdminPage(location.pathname);

    return (
      <>
        <ScrollToTop />
        <AdminLayout
          adminPage={activeAdminPage}
          onNavigate={navigateAdmin}
          onGoToPublicSite={() => navigate("/")}
        >
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route
                path="/admin"
                element={<AdminHome onNavigate={navigateAdmin} />}
              />
              <Route
                path="/admin/menu"
                element={<MenuAdmin userEmail={user.email} />}
              />
              <Route path="/admin/photos" element={<ImagesAdmin />} />
              <Route path="/admin/customers" element={<CustomersRoute />} />
              <Route path="/admin/orders" element={<OrdersRoute />} />
              <Route path="/admin/prep" element={<PrepAdmin />} />
              <Route path="/admin/contact" element={<BusinessSettings />} />
              <Route
                path="/admin/policy"
                element={<Navigate to="/admin/settings?tab=policy" replace />}
              />
              <Route
                path="/admin/options"
                element={<Navigate to="/admin/settings?tab=options" replace />}
              />
              <Route
                path="/admin/settings"
                element={<OperationsSettingsPage />}
              />
              <Route
                path="/admin/guide"
                element={<AdminGuide onNavigate={navigateAdmin} />}
              />
              <Route
                path="/admin/*"
                element={<Navigate to="/admin" replace />}
              />
            </Routes>
          </Suspense>
        </AdminLayout>
      </>
    );
  }

  // --- Public storefront routes ---
  const activePublicPage = pathnameToPublicPage(location.pathname);

  return (
    <>
      <ScrollToTop />
      <PublicLayout
        publicPage={activePublicPage}
        cartItemCount={cartItemCount}
        isSignedIn={Boolean(user)}
        onNavigate={navigatePublic}
        onAccountClick={() => {
          setReturnToCheckoutAfterLogin(false);
          navigate(user ? "/my-orders" : "/login");
        }}
        onProfileClick={() => {
          setReturnToCheckoutAfterLogin(false);
          navigate(user ? "/profile" : "/login");
        }}
      >
        <Suspense fallback={<PageLoader />}>
          <Routes>
          <Route
            path="/"
            element={<PublicHome onNavigate={navigatePublic} />}
          />
          <Route
            path="/menu"
            element={
              <PublicMenu
                categories={categories}
                menuItems={menuItems}
                cart={cart}
                onUpdateCartQty={updateCartQty}
                onGoToCheckout={() => navigate("/checkout")}
              />
            }
          />
          <Route
            path="/gallery"
            element={<PublicGallery onNavigate={navigatePublic} />}
          />
          <Route
            path="/checkout"
            element={
              <PublicCheckout
                user={user}
                cartOrderItems={cartOrderItems}
                menuItems={menuItems}
                onRemoveItem={(menuItemId) =>
                  setCart((prev) => {
                    const next = { ...prev };
                    delete next[menuItemId];
                    return next;
                  })
                }
                onClearCart={() => setCart({})}
                onBackToMenu={() => navigate("/menu")}
                onRequireLogin={() => {
                  setReturnToCheckoutAfterLogin(true);
                  navigate("/login");
                }}
                onGoToMyOrders={() => navigate("/my-orders")}
              />
            }
          />
          <Route
            path="/about"
            element={<PublicAbout onNavigate={navigatePublic} />}
          />
          <Route
            path="/policies"
            element={<PublicPolicies onNavigate={navigatePublic} />}
          />
          <Route
            path="/login"
            element={
              user ? (
                <Navigate to="/my-orders" replace />
              ) : (
                <CustomerLogin
                  onSuccess={() => {
                    if (returnToCheckoutAfterLogin) {
                      setReturnToCheckoutAfterLogin(false);
                      navigate("/checkout");
                    } else {
                      navigate("/my-orders");
                    }
                  }}
                  onAdminLoginClick={() => navigate("/admin")}
                />
              )
            }
          />
          <Route
            path="/my-orders"
            element={
              user ? (
                <CustomerOrders
                  user={user}
                  onGoToMenu={() => navigate("/menu")}
                  onGoToProfile={() => navigate("/profile")}
                  onGoToPolicies={() => navigate("/policies")}
                  onReorder={handleReorder}
                />
              ) : (
                <CustomerLogin
                  onSuccess={() => navigate("/my-orders")}
                  onAdminLoginClick={() => navigate("/admin")}
                />
              )
            }
          />
          <Route
            path="/profile"
            element={
              user ? (
                <CustomerProfile
                  user={user}
                  onGoToOrders={() => navigate("/my-orders")}
                />
              ) : (
                <CustomerLogin
                  onSuccess={() => navigate("/profile")}
                  onAdminLoginClick={() => navigate("/admin")}
                />
              )
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </PublicLayout>
    </>
  );
}

export default function App() {
  return (
    <SiteSettingsProvider>
      <AppShell />
    </SiteSettingsProvider>
  );
}
