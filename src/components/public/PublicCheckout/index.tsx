/**
 * @fileoverview Top-level public checkout view coordinating the order summary,
 * authentication gate, checkout form, and submission confirmation screen.
 */
import { useMemo, useState } from "react";
import { ArrowLeft, ShoppingBag, User as UserIcon } from "lucide-react";
import type { User } from "firebase/auth";
import type { MenuItem } from "../../../types/menu";
import type { OrderItem } from "../../../types/order";
import CheckoutForm from "./CheckoutForm";
import CheckoutOrderSummary, {
  type ItemCustomization,
} from "./CheckoutOrderSummary";
import OrderSubmittedView from "./OrderSubmittedView";
import { useCheckoutProfiles } from "./useCheckoutProfiles";

/** Props for {@link PublicCheckout}. */
interface PublicCheckoutProps {
  /** Signed-in Firebase user, or null when unauthenticated. */
  user: User | null;
  /** Computed order line items derived from the menu cart. */
  cartOrderItems: OrderItem[];
  /** Live menu items used to validate optional lead-time notices. */
  menuItems?: MenuItem[];
  /** Removes a line item from the cart by menu item ID. */
  onRemoveItem: (menuItemId: string) => void;
  /** Clears the entire cart after a successful order submission. */
  onClearCart: () => void;
  /** Navigates back to the public menu. */
  onBackToMenu: () => void;
  /** Navigates to the customer login view. */
  onRequireLogin: () => void;
  /** Navigates to the customer's orders page. */
  onGoToMyOrders: () => void;
}

/**
 * Displays checkout for the current cart, prompting unauthenticated users to
 * sign in and showing {@link OrderSubmittedView} once an order is created.
 */
export default function PublicCheckout({
  user,
  cartOrderItems,
  menuItems,
  onRemoveItem,
  onClearCart,
  onBackToMenu,
  onRequireLogin,
  onGoToMyOrders,
}: PublicCheckoutProps) {
  const { customerId, savedProfiles, defaultProfile, preferredSpiceLevel } =
    useCheckoutProfiles(user);
  const [submittedOrderNumber, setSubmittedOrderNumber] = useState<
    string | null
  >(null);
  const [itemCustomizations, setItemCustomizations] = useState<
    Record<string, ItemCustomization>
  >({});

  // Merge customer-selected optional dietary tags & per-item spice:
  // 1) per-item tweak at Checkout, 2) customer's saved Profile preference (if set),
  // 3) admin's menu default spice level (if set).
  const customizedOrderItems: OrderItem[] = useMemo(
    () =>
      cartOrderItems.map((item) => {
        const custom = itemCustomizations[item.menuItemId];
        const menuItem = menuItems?.find((m) => m.id === item.menuItemId);
        const spice =
          custom?.spiceLevel ||
          preferredSpiceLevel ||
          menuItem?.defaultSpiceLevel ||
          "";
        const optTags = custom?.selectedOptionalTags || [];
        return {
          ...item,
          ...(optTags.length > 0 ? { selectedOptionalTags: optTags } : {}),
          ...(spice ? { spiceLevel: spice } : {}),
        };
      }),
    [cartOrderItems, itemCustomizations, menuItems, preferredSpiceLevel],
  );

  const customizedSpiceIds = useMemo(
    () =>
      Object.entries(itemCustomizations)
        .filter(([, c]) => Boolean(c.spiceLevel))
        .map(([id]) => id),
    [itemCustomizations],
  );

  const toggleItemOptionalTag = (menuItemId: string, tag: string) => {
    setItemCustomizations((prev) => {
      const existing = prev[menuItemId] || {
        selectedOptionalTags: [],
        spiceLevel: "",
      };
      const hasTag = existing.selectedOptionalTags.includes(tag);
      return {
        ...prev,
        [menuItemId]: {
          ...existing,
          selectedOptionalTags: hasTag
            ? existing.selectedOptionalTags.filter((t) => t !== tag)
            : [...existing.selectedOptionalTags, tag],
        },
      };
    });
  };

  const setItemSpiceLevel = (menuItemId: string, spiceLevel: string) => {
    setItemCustomizations((prev) => {
      const existing = prev[menuItemId] || {
        selectedOptionalTags: [],
        spiceLevel: "",
      };
      return {
        ...prev,
        [menuItemId]: { ...existing, spiceLevel },
      };
    });
  };

  const subtotal = useMemo(
    () => customizedOrderItems.reduce((sum, item) => sum + item.lineTotal, 0),
    [customizedOrderItems],
  );

  if (submittedOrderNumber) {
    return (
      <OrderSubmittedView
        orderNumber={submittedOrderNumber}
        onGoToMyOrders={onGoToMyOrders}
        onBackToMenu={onBackToMenu}
      />
    );
  }

  return (
    <main className="max-w-5xl mx-auto px-4 py-8 sm:py-10 space-y-6">
      {/* Header Card */}
      <section className="bg-gradient-to-br from-amber-50/80 via-white to-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100/80 text-amber-800 px-3 py-0.5 text-[11px] font-medium">
            <ShoppingBag className="w-3 h-3" />
            Order Request
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Checkout
          </h1>
          <p className="text-sm text-slate-600">
            Review your items and choose which name, contact info, or venue to
            place this order under.
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToMenu}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Menu
        </button>
      </section>

      {customizedOrderItems.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-12 sm:p-16 text-center space-y-4 shadow-xs">
          <div className="h-14 w-14 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center mx-auto">
            <ShoppingBag className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900">
              Your cart is empty
            </h2>
            <p className="text-sm text-slate-500 max-w-sm mx-auto">
              Add your favorite homemade dishes from the menu to start building
              your catering request.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToMenu}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 transition-colors cursor-pointer"
          >
            Browse Menu
          </button>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          <CheckoutOrderSummary
            items={customizedOrderItems}
            menuItems={menuItems}
            preferredSpiceLevel={preferredSpiceLevel}
            customizedSpiceIds={customizedSpiceIds}
            subtotal={subtotal}
            onRemoveItem={onRemoveItem}
            onToggleOptionalTag={toggleItemOptionalTag}
            onChangeItemSpice={setItemSpiceLevel}
          />

          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-sm space-y-5">
            {!user ? (
              <div className="text-center py-8 space-y-4">
                <div className="h-14 w-14 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-700 flex items-center justify-center mx-auto">
                  <UserIcon className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <p className="text-base font-semibold text-slate-900">
                    Sign in to submit your request
                  </p>
                  <p className="text-sm text-slate-500 max-w-sm mx-auto">
                    Create a free customer account or log in so you can track
                    updates and access your order receipt.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onRequireLogin}
                  className="rounded-xl bg-amber-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 transition-colors cursor-pointer"
                >
                  Login / Create Account
                </button>
              </div>
            ) : (
              <>
                {/* Key on user UID + default profile ID so CheckoutForm remounts with fresh
                initial state after account switches or once async profiles finish loading. */}
                <CheckoutForm
                  key={`${user.uid}:${defaultProfile?.id || "loading"}`}
                  user={user}
                  customerId={customerId}
                  savedProfiles={savedProfiles}
                  initialProfile={defaultProfile}
                  cartOrderItems={customizedOrderItems}
                  menuItems={menuItems}
                  subtotal={subtotal}
                  onOrderSubmitted={(orderNumber) => {
                    setSubmittedOrderNumber(orderNumber);
                    setItemCustomizations({});
                    onClearCart();
                  }}
                />
              </>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
