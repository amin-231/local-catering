/**
 * @fileoverview Atomic Firestore transaction helper for submitting public
 * catering orders while keeping saved customer contact profiles synchronized.
 */
import {
  collection,
  doc,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";
import type { User } from "firebase/auth";
import { syncPrimaryAddress } from "../../../lib/customerAddresses";
import { getNowLocalDateTime } from "../../../lib/dateUtils";
import { db } from "../../../lib/firebase";
import { generateOrderNumber } from "../../../lib/orderMeta";
import { syncCustomerAccount } from "../../../lib/syncCustomer";
import type { Customer, CustomerProfile } from "../../../types/customer";
import type { FulfillmentType, OrderItem, PaymentMethod } from "../../../types/order";

/** Payload accepted by {@link placePublicOrder}. */
export interface PlaceOrderInput {
  /** Authenticated Firebase user placing the order. */
  user: User;
  /** Existing customer document ID, or null to resolve/sync on demand. */
  customerId: string | null;
  /** Current saved contact/venue profiles (used only as fallback metadata). */
  savedProfiles: CustomerProfile[];
  /** Selected saved profile ID, or `"new"` for an unsaved contact/venue. */
  selectedProfileId: string;
  /** Whether a `"new"` profile should be persisted to the customer document. */
  saveProfileForFuture: boolean;
  /** Whether a newly saved profile should replace the current default. */
  makeNewDefault: boolean;
  /** Friendly label for the contact/venue (e.g., `"Downtown Office"`). */
  profileLabel: string;
  /** Contact/invoice name for this order. */
  contactName: string;
  /** Contact email address (normalized to lowercase when stored). */
  contactEmail: string;
  /** Contact phone number. */
  contactPhone: string;
  /** Delivery/venue address (stored on the order only for deliveries). */
  contactAddress: string;
  /** Whether the order is pick-up or delivery. */
  fulfillmentType: FulfillmentType;
  /** Preferred `datetime-local` value, or empty string if unset. */
  deliveryDateTime: string;
  /** Optional customer notes (allergies, utensils, gate code, etc.). */
  notes: string;
  /** Optional customer-chosen spice/hotness preference (e.g., Mild, Medium, Hot). */
  spiceLevel?: string;
  /** Ordered line items with pricing snapshots. */
  items: OrderItem[];
  /** Order subtotal before any delivery fee, tax, or discounts. */
  subtotal: number;
  /** Optional flat delivery fee ($) applied on delivery orders. */
  deliveryFee?: number;
  /** Optional sales tax ($) applied when enabled in store settings. */
  taxAmount?: number;
  /** Default payment method chosen from enabled store settings. */
  paymentMethod?: PaymentMethod;
}

/**
 * Ensures the customer record exists, then atomically updates the customer's
 * saved profiles/default fields AND creates the new order document in a single
 * Firestore transaction so partial writes can never occur.
 *
 * @returns The newly created Firestore order ID and stored order number.
 */
export async function placePublicOrder(
  input: PlaceOrderInput,
): Promise<{ orderId: string; orderNumber: string }> {
  const {
    user,
    customerId,
    selectedProfileId,
    saveProfileForFuture,
    makeNewDefault,
    profileLabel,
    contactName,
    contactEmail,
    contactPhone,
    contactAddress,
    fulfillmentType,
    deliveryDateTime,
    notes,
    spiceLevel,
    items,
    subtotal,
    deliveryFee = 0,
    taxAmount = 0,
    paymentMethod = "zelle",
  } = input;

  // Ensure the customer document exists before starting the transaction.
  const cId = customerId || (await syncCustomerAccount(user));
  const customerRef = doc(db, "customers", cId);
  const newOrderRef = doc(collection(db, "orders"));
  const orderNumber = generateOrderNumber(newOrderRef.id);

  const nowLocal = getNowLocalDateTime();
  const eventDatePart = deliveryDateTime
    ? deliveryDateTime.slice(0, 10)
    : nowLocal.slice(0, 10);
  const trimmedName = contactName.trim();
  const trimmedEmail = contactEmail.trim().toLowerCase();
  const trimmedPhone = contactPhone.trim();
  const trimmedAddress = contactAddress.trim();
  const trimmedLabel = profileLabel.trim() || trimmedName;

  // Pre-compute deterministic ID outside the transaction so retries are idempotent.
  const newProfileId = `prof_${Date.now()}`;

  await runTransaction(db, async (tx) => {
    const customerSnap = await tx.get(customerRef);
    if (!customerSnap.exists()) {
      throw new Error("Customer record could not be found.");
    }

    const data = customerSnap.data() as Omit<Customer, "id">;
    let nextProfiles: CustomerProfile[] =
      data.profiles && data.profiles.length > 0
        ? data.profiles.map((p) => ({ ...p }))
        : [
            {
              id: "default",
              label: "Default (Account)",
              name: data.name || user.displayName || trimmedName,
              email: data.email || user.email || trimmedEmail,
              phone: data.phone || trimmedPhone,
              address: data.address || trimmedAddress,
              isDefault: true,
            },
          ];

    // Update customer profiles atomically alongside order creation.
    if (selectedProfileId === "new" && saveProfileForFuture) {
      const shouldBeDefault = makeNewDefault || nextProfiles.length === 0;
      const newProfile: CustomerProfile = {
        id: newProfileId,
        label: trimmedLabel,
        name: trimmedName,
        email: trimmedEmail,
        phone: trimmedPhone,
        address: trimmedAddress,
        isDefault: shouldBeDefault,
      };

      if (shouldBeDefault) {
        nextProfiles = nextProfiles.map((p) => ({ ...p, isDefault: false }));
      }
      nextProfiles.push(newProfile);

      tx.update(customerRef, {
        profiles: nextProfiles,
        ...(shouldBeDefault
          ? {
              name: newProfile.name,
              email: newProfile.email,
              phone: newProfile.phone,
              address: newProfile.address,
              addresses: syncPrimaryAddress(
                data.addresses,
                newProfile.address,
                newProfile.label,
              ),
            }
          : {}),
      });
    } else if (selectedProfileId !== "new") {
      const idx = nextProfiles.findIndex((p) => p.id === selectedProfileId);
      if (idx >= 0) {
        const updatedProfile: CustomerProfile = {
          ...nextProfiles[idx],
          name: trimmedName,
          email: trimmedEmail,
          phone: trimmedPhone,
          address: trimmedAddress,
        };
        nextProfiles[idx] = updatedProfile;

        tx.update(customerRef, {
          profiles: nextProfiles,
          ...(updatedProfile.isDefault
            ? {
                name: updatedProfile.name,
                email: updatedProfile.email,
                phone: updatedProfile.phone,
                address: updatedProfile.address,
                addresses: syncPrimaryAddress(
                  data.addresses,
                  updatedProfile.address,
                  updatedProfile.label,
                ),
              }
            : {}),
        });
      }
    }

    const cleanDeliveryFee =
      fulfillmentType === "delivery" && deliveryFee > 0 ? deliveryFee : 0;
    const cleanTax = taxAmount > 0 ? taxAmount : 0;
    const computedTotal =
      Math.round((subtotal + cleanDeliveryFee + cleanTax + Number.EPSILON) * 100) /
      100;

    // Create the order in the same atomic transaction (omit milestone timestamps per rules).
    tx.set(newOrderRef, {
      orderNumber,
      customerId: cId,
      customerName: trimmedName,
      customerEmail: trimmedEmail,
      customerPhone: trimmedPhone,
      eventDate: eventDatePart,
      orderDateTime: nowLocal,
      deliveryDateTime: deliveryDateTime || null,
      fulfillmentType,
      deliveryAddressLabel:
        fulfillmentType === "delivery" ? trimmedLabel : "",
      deliveryAddress: fulfillmentType === "delivery" ? trimmedAddress : "",
      status: "not_yet_accepted",
      items,
      subtotalAmount: subtotal,
      deliveryFee: cleanDeliveryFee,
      taxAmount: cleanTax,
      orderDiscount: 0,
      totalAmount: computedTotal,
      paymentStatus: "unpaid",
      depositAmount: 0,
      paymentMethod,
      notes: notes.trim(),
      ...(spiceLevel?.trim() ? { spiceLevel: spiceLevel.trim() } : {}),
      createdAt: serverTimestamp(),
    });
  });

  return { orderId: newOrderRef.id, orderNumber };
}
