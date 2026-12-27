/**
 * @file Admin form for creating a new order with customer lookup, scheduling,
 * payment tracking, fulfillment/address selection, itemized pricing, and notes.
 */
import { useMemo, useState, type FormEvent } from "react";
import { ClipboardList, ExternalLink, Store, Truck } from "lucide-react";
import {
  getEffectiveOperations,
  getLocalTodayYmd,
} from "../../../lib/scheduleOverrides";
import {
  computeCheckoutCharges,
  computeDiscountedTaxableSubtotal,
  useSiteSettings,
} from "../../../lib/siteSettings";
import type { Customer } from "../../../types/customer";
import type { MenuItem } from "../../../types/menu";
import type {
  FulfillmentType,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from "../../../types/order";
import CustomerPicker from "./CustomerPicker";
import OrderItemsBuilder from "./OrderItemsBuilder";
import { createOrder } from "./orderActions";
import {
  getCustomerAddresses,
  getDisplayedDeposit,
  getGoogleMapsSearchUrl,
  getNowLocalDateTime,
  PAYMENT_METHODS,
  PAYMENT_STATUS_OPTIONS,
  STATUS_OPTIONS,
} from "./orderUtils";

interface CreateOrderFormProps {
  customers: Customer[];
  menuItems: MenuItem[];
}

interface OrderFormState {
  selectedCustomerId: string;
  customerPickerSearch: string;
  orderDateTime: string;
  deliveryDateTime: string;
  fulfillmentType: FulfillmentType;
  selectedAddressId: string;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  depositAmount: string;
  paymentMethod: PaymentMethod;
  /** Customer-visible notes printed on the invoice/receipt. */
  orderNotes: string;
  orderDiscount: string;
  /** Admin-only discount reason; never shown on receipts or to customers. */
  orderDiscountNote: string;
  draftItems: OrderItem[];
}

const createInitialForm = (): OrderFormState => ({
  selectedCustomerId: "",
  customerPickerSearch: "",
  orderDateTime: getNowLocalDateTime(),
  deliveryDateTime: "",
  fulfillmentType: "pickup",
  selectedAddressId: "",
  orderStatus: "not_yet_accepted",
  paymentStatus: "unpaid",
  depositAmount: "",
  paymentMethod: "zelle",
  orderNotes: "",
  orderDiscount: "",
  orderDiscountNote: "",
  draftItems: [],
});

/**
 * Orchestrates new order creation inside the admin portal.
 *
 * Derives the active delivery address (falling back to the customer's first saved
 * address) and clamps discounts/totals before calling `createOrder`. Resets all
 * fields via `createInitialForm()` only after the Firestore write succeeds.
 */
export default function CreateOrderForm({
  customers,
  menuItems,
}: CreateOrderFormProps) {
  const { operations, scheduleRules } = useSiteSettings();
  const [todayYmd] = useState(() => getLocalTodayYmd());
  const [form, setForm] = useState<OrderFormState>(createInitialForm);
  const [applyStoreCharges, setApplyStoreCharges] = useState(true);
  const [lastCreatedOrderNumber, setLastCreatedOrderNumber] = useState<
    string | null
  >(null);

  const updateField = <K extends keyof OrderFormState>(
    key: K,
    value: OrderFormState[K],
  ) => setForm((prev) => ({ ...prev, [key]: value }));

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === form.selectedCustomerId) || null,
    [customers, form.selectedCustomerId],
  );

  const availableAddresses = useMemo(
    () => getCustomerAddresses(selectedCustomer),
    [selectedCustomer],
  );

  // Fall back to the first saved address when switching customers or when selection is cleared.
  const chosenDeliveryAddress = useMemo(
    () =>
      availableAddresses.find((a) => a.id === form.selectedAddressId) ||
      availableAddresses[0] ||
      null,
    [availableAddresses, form.selectedAddressId],
  );

  const draftSubtotal = form.draftItems.reduce(
    (sum, item) => sum + item.lineTotal,
    0,
  );
  const parsedDraftOrderDiscount = form.orderDiscount.trim()
    ? Math.max(0, parseFloat(form.orderDiscount) || 0)
    : 0;
  const discountedSubtotal = Math.max(
    0,
    draftSubtotal - parsedDraftOrderDiscount,
  );
  const discountedTaxableSubtotal = computeDiscountedTaxableSubtotal(
    form.draftItems,
    draftSubtotal,
    parsedDraftOrderDiscount,
  );
  const selectedDateYmd = form.deliveryDateTime
    ? form.deliveryDateTime.slice(0, 10)
    : todayYmd;
  const effectiveOps = useMemo(
    () => getEffectiveOperations(operations, scheduleRules, selectedDateYmd),
    [operations, scheduleRules, selectedDateYmd],
  );
  const storeCharges = computeCheckoutCharges(
    discountedSubtotal,
    form.fulfillmentType,
    effectiveOps,
    discountedTaxableSubtotal,
  );
  const draftDeliveryFee = applyStoreCharges ? storeCharges.deliveryFee : 0;
  const draftTaxAmount = applyStoreCharges ? storeCharges.taxAmount : 0;
  const draftTotal = applyStoreCharges
    ? storeCharges.totalAmount
    : discountedSubtotal;

  const handleCreateOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) {
      alert("Please search and select a customer first.");
      return;
    }
    if (form.draftItems.length === 0) {
      alert("Please add at least one menu item to the order.");
      return;
    }

    let deliveryAddressLabel = "";
    let deliveryAddress = "";

    if (form.fulfillmentType === "delivery") {
      if (!chosenDeliveryAddress) {
        alert(
          "This customer has no saved delivery address. Please add one in the Customers tab or choose Pick-up.",
        );
        return;
      }
      deliveryAddressLabel = chosenDeliveryAddress.label;
      deliveryAddress = chosenDeliveryAddress.address;
    }

    if (form.paymentStatus === "deposit_paid") {
      const parsedDep = form.depositAmount.trim()
        ? parseFloat(form.depositAmount)
        : 0;
      if (!Number.isNaN(parsedDep) && parsedDep > draftTotal) {
        alert(
          `Deposit amount ($${parsedDep.toFixed(2)}) cannot be higher than the order total ($${draftTotal.toFixed(2)}). Choose "Paid in Full" or lower the deposit amount.`,
        );
        return;
      }
    }

    try {
      const orderNumber = await createOrder({
        customer: selectedCustomer,
        orderDateTime: form.orderDateTime,
        deliveryDateTime: form.deliveryDateTime,
        fulfillmentType: form.fulfillmentType,
        deliveryAddressLabel,
        deliveryAddress,
        orderStatus: form.orderStatus,
        items: form.draftItems,
        subtotalAmount: draftSubtotal,
        deliveryFee: draftDeliveryFee,
        taxAmount: draftTaxAmount,
        orderDiscount: parsedDraftOrderDiscount,
        orderDiscountNote: form.orderDiscountNote,
        totalAmount: draftTotal,
        paymentStatus: form.paymentStatus,
        depositAmount: form.depositAmount,
        paymentMethod: form.paymentMethod,
        notes: form.orderNotes,
      });
      setLastCreatedOrderNumber(orderNumber);
    } catch (err) {
      console.error(err);
      alert("Could not save the order. Please try again.");
      return;
    }

    setForm(createInitialForm());
  };

  return (
    <form
      onSubmit={handleCreateOrder}
      className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-5"
    >
      <h3 className="text-base font-semibold">Create New Order</h3>

      {lastCreatedOrderNumber && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-800">
          <span>
            Order <strong className="font-mono">#{lastCreatedOrderNumber}</strong>{" "}
            created and saved.
          </span>
          <button
            type="button"
            onClick={() => setLastCreatedOrderNumber(null)}
            className="text-emerald-700 hover:underline font-medium cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Customer & Initial Status */}
      <div className="grid gap-3 sm:grid-cols-2">
        <CustomerPicker
          customers={customers}
          selectedCustomerId={form.selectedCustomerId}
          searchQuery={form.customerPickerSearch}
          onSearchQueryChange={(val) => updateField("customerPickerSearch", val)}
          onSelectCustomer={(id, label) =>
            setForm((prev) => ({
              ...prev,
              selectedCustomerId: id,
              customerPickerSearch: label,
            }))
          }
          onClearCustomer={() => updateField("selectedCustomerId", "")}
        />

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Initial Status
          </label>
          <select
            value={form.orderStatus}
            onChange={(e) =>
              updateField("orderStatus", e.target.value as OrderStatus)
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Order & Delivery/Pick-up Schedule */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Order Date & Time
          </label>
          <input
            type="datetime-local"
            required
            value={form.orderDateTime}
            onChange={(e) => updateField("orderDateTime", e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            {form.fulfillmentType === "delivery"
              ? "Delivery Date & Time"
              : "Pick-up Date & Time"}
          </label>
          <input
            type="datetime-local"
            required
            value={form.deliveryDateTime}
            onChange={(e) => updateField("deliveryDateTime", e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
      </div>

      {/* Payment Tracking */}
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
        <p className="text-xs font-semibold text-slate-700 uppercase tracking-wide">
          Payment Tracking
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Payment Status
            </label>
            <select
              value={form.paymentStatus}
              onChange={(e) =>
                updateField("paymentStatus", e.target.value as PaymentStatus)
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {PAYMENT_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Payment Method
            </label>
            <select
              value={form.paymentMethod}
              onChange={(e) =>
                updateField("paymentMethod", e.target.value as PaymentMethod)
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Deposit Amount ($)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              disabled={
                form.paymentStatus === "unpaid" || form.paymentStatus === "paid"
              }
              value={getDisplayedDeposit(
                form.paymentStatus,
                draftTotal,
                form.depositAmount,
              )}
              onChange={(e) => updateField("depositAmount", e.target.value)}
              placeholder="0.00"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-slate-100"
            />
          </div>
        </div>
      </div>

      {/* Fulfillment & Delivery Address */}
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold text-slate-700 uppercase tracking-wide mr-1">
            Fulfillment
          </span>
          <button
            type="button"
            onClick={() => updateField("fulfillmentType", "pickup")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium border cursor-pointer transition-colors ${
              form.fulfillmentType === "pickup"
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
            }`}
          >
            <Store className="w-4 h-4" />
            Pick-up
          </button>
          <button
            type="button"
            onClick={() => updateField("fulfillmentType", "delivery")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium border cursor-pointer transition-colors ${
              form.fulfillmentType === "delivery"
                ? "bg-blue-600 text-white border-blue-600"
                : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
            }`}
          >
            <Truck className="w-4 h-4" />
            Delivery
          </button>
        </div>

        {form.fulfillmentType === "delivery" && (
          <div className="space-y-1">
            <label className="block text-xs font-medium text-slate-600">
              Select Delivery Address
            </label>
            {availableAddresses.length === 0 ? (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
                {selectedCustomer
                  ? "No saved addresses for this customer yet. Add one on the Customers page or switch to Pick-up."
                  : "Select a customer above to see saved delivery addresses."}
              </p>
            ) : (
              <div className="flex items-center gap-2">
                <select
                  required
                  value={chosenDeliveryAddress?.id || ""}
                  onChange={(e) =>
                    updateField("selectedAddressId", e.target.value)
                  }
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {availableAddresses.map((addr) => (
                    <option key={addr.id} value={addr.id}>
                      {addr.label}: {addr.address}
                    </option>
                  ))}
                </select>
                {chosenDeliveryAddress && (
                  <a
                    href={getGoogleMapsSearchUrl(chosenDeliveryAddress.address)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700 hover:bg-blue-100 shrink-0"
                    title="Open selected address in Google Maps"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open in Maps
                  </a>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Menu Items & Discounts */}
      <OrderItemsBuilder
        menuItems={menuItems}
        draftItems={form.draftItems}
        subtotal={draftSubtotal}
        total={draftTotal}
        customerPreferredSpice={selectedCustomer?.preferredSpiceLevel || ""}
        customerPreferredDietaryTags={
          selectedCustomer?.preferredDietaryTags || []
        }
        discount={{
          amount: form.orderDiscount,
          note: form.orderDiscountNote,
          parsed: parsedDraftOrderDiscount,
          onAmountChange: (val) => updateField("orderDiscount", val),
          onNoteChange: (val) => updateField("orderDiscountNote", val),
        }}
        onAddDraftItem={(item) =>
          setForm((prev) => ({
            ...prev,
            draftItems: [...prev.draftItems, item],
          }))
        }
        onRemoveDraftItem={(idx) =>
          setForm((prev) => ({
            ...prev,
            draftItems: prev.draftItems.filter((_, i) => i !== idx),
          }))
        }
      />

      {/* Store Delivery Fee / Sales Tax Toggle */}
      {(effectiveOps.deliveryFee > 0 || effectiveOps.taxRatePercent > 0) && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-1.5 text-xs">
          <label className="inline-flex items-center gap-2 font-medium text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={applyStoreCharges}
              onChange={(e) => setApplyStoreCharges(e.target.checked)}
              className="rounded border-slate-300"
            />
            Apply Store Tax &amp; Delivery Fee Settings (uncheck for tax-exempt
            groups / custom quotes)
          </label>
          {applyStoreCharges && (
            <p className="text-[11px] text-slate-600 pl-5">
              Delivery Fee: <strong>${draftDeliveryFee.toFixed(2)}</strong>
              {" • "}
              Sales Tax ({effectiveOps.taxRatePercent}%
              {effectiveOps.taxAppliesTo === "taxable_items_only"
                ? " on taxable items"
                : ""}
              ): <strong>${draftTaxAmount.toFixed(2)}</strong>
              {" • "}
              Final Total: <strong>${draftTotal.toFixed(2)}</strong>
            </p>
          )}
        </div>
      )}

      {/* Customer-visible notes (included on printed receipts; distinct from internal discount notes). */}
      <div>
        <label className="block text-xs font-medium text-slate-600 mb-1">
          Order Notes (Shown on Receipt)
        </label>
        <input
          type="text"
          value={form.orderNotes}
          onChange={(e) => updateField("orderNotes", e.target.value)}
          placeholder="Spice level, utensils, gate code, special requests"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>

      <button
        type="submit"
        disabled={!selectedCustomer || form.draftItems.length === 0}
        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
      >
        <ClipboardList className="w-4 h-4" />
        Save Order
      </button>
    </form>
  );
}
