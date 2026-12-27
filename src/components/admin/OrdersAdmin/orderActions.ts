/**
 * @file Atomic Firestore write actions for order creation and status progression.
 * Re-exports edit and cancellation/deletion helpers from sibling modules so
 * existing callers can continue importing from `./orderActions`.
 */
import {
  collection,
  doc,
  runTransaction,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { db } from "../../../lib/firebase";
import { roundMoney } from "../../../lib/siteSettings";
import type { Customer } from "../../../types/customer";
import type {
  FulfillmentType,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from "../../../types/order";
import { generateOrderNumber, getNowLocalDateTime } from "./orderUtils";

export * from "./orderCancelActions";
export * from "./orderEditActions";

/** Input payload required to persist a new order document to Firestore. */
export interface CreateOrderInput {
  customer: Customer;
  orderDateTime: string;
  deliveryDateTime: string;
  fulfillmentType: FulfillmentType;
  deliveryAddressLabel: string;
  deliveryAddress: string;
  orderStatus: OrderStatus;
  items: OrderItem[];
  subtotalAmount: number;
  deliveryFee?: number;
  taxAmount?: number;
  orderDiscount: number;
  orderDiscountNote: string;
  totalAmount: number;
  paymentStatus: PaymentStatus;
  depositAmount: string;
  paymentMethod: PaymentMethod;
  notes: string;
}

/**
 * Creates a new order document in Firestore with a persistent `orderNumber`,
 * milestone timestamps prefilled up to the chosen initial `orderStatus`, and
 * a normalized deposit amount.
 *
 * @returns The newly created order's persistent `orderNumber`.
 */
export async function createOrder(input: CreateOrderInput): Promise<string> {
  const {
    customer,
    orderDateTime,
    deliveryDateTime,
    fulfillmentType,
    deliveryAddressLabel,
    deliveryAddress,
    orderStatus,
    items,
    subtotalAmount,
    deliveryFee = 0,
    taxAmount = 0,
    orderDiscount,
    orderDiscountNote,
    totalAmount,
    paymentStatus,
    depositAmount,
    paymentMethod,
    notes,
  } = input;

  const eventDatePart = deliveryDateTime
    ? deliveryDateTime.slice(0, 10)
    : orderDateTime.slice(0, 10);
  const cleanSubtotal = roundMoney(Math.max(0, subtotalAmount));
  const cleanDeliveryFee = roundMoney(Math.max(0, deliveryFee));
  const cleanTax = roundMoney(Math.max(0, taxAmount));
  const cleanTotal = roundMoney(Math.max(0, totalAmount));
  const parsedDeposit = depositAmount.trim() ? parseFloat(depositAmount) : 0;
  const nowLocal = getNowLocalDateTime();
  const newOrderRef = doc(collection(db, "orders"));
  const orderNumber = generateOrderNumber(newOrderRef.id);

  await setDoc(newOrderRef, {
    orderNumber,
    customerId: customer.id,
    customerName: customer.name,
    customerEmail: (customer.email || "").trim().toLowerCase(),
    customerPhone: customer.phone,
    eventDate: eventDatePart,
    orderDateTime: orderDateTime || nowLocal,
    deliveryDateTime: deliveryDateTime || null,
    // Backfill stage timestamps so orders created mid-workflow have consistent history.
    acceptedAt:
      orderStatus !== "not_yet_accepted" && orderStatus !== "cancelled"
        ? nowLocal
        : null,
    gotGroceriesAt:
      orderStatus === "got_groceries" ||
      orderStatus === "in_progress" ||
      orderStatus === "completed"
        ? nowLocal
        : null,
    inProgressAt:
      orderStatus === "in_progress" || orderStatus === "completed"
        ? nowLocal
        : null,
    completedAt: orderStatus === "completed" ? nowLocal : null,
    cancelledAt: orderStatus === "cancelled" ? nowLocal : null,
    fulfillmentType,
    ...(fulfillmentType === "delivery"
      ? { deliveryAddressLabel, deliveryAddress }
      : { deliveryAddressLabel: "", deliveryAddress: "" }),
    status: orderStatus,
    items,
    subtotalAmount: cleanSubtotal,
    ...(cleanDeliveryFee > 0 ? { deliveryFee: cleanDeliveryFee } : {}),
    ...(cleanTax > 0 ? { taxAmount: cleanTax } : {}),
    orderDiscount: roundMoney(Math.max(0, orderDiscount)),
    orderDiscountNote: orderDiscountNote.trim(),
    totalAmount: cleanTotal,
    paymentStatus,
    // Clamp deposit: full total for paid, 0 for unpaid, [0..cleanTotal] for partial.
    depositAmount:
      paymentStatus === "paid"
        ? cleanTotal
        : paymentStatus === "unpaid"
          ? 0
          : Number.isNaN(parsedDeposit)
            ? 0
            : Math.min(cleanTotal, Math.max(0, roundMoney(parsedDeposit))),
    paymentMethod,
    notes: notes.trim(),
    createdAt: serverTimestamp(),
  });

  return orderNumber;
}

/** Optional settings applied when accepting an order. */
export interface AcceptOrderOptions {
  pauseCustomerCancel?: boolean;
  pauseNote?: string;
}

/**
 * Atomically advances an order to `nextStatus`, backfilling any missing earlier
 * milestone timestamps from the latest Firestore snapshot.
 */
export async function advanceOrderStatus(
  order: Order,
  nextStatus: OrderStatus,
  options?: AcceptOrderOptions,
) {
  const orderRef = doc(db, "orders", order.id);
  const nowLocal = getNowLocalDateTime();

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(orderRef);
    if (!snap.exists()) return;
    const latest = snap.data() as Omit<Order, "id">;

    // Guard against advancing an order that was cancelled concurrently in another tab.
    if (latest.status === "cancelled") {
      throw new Error("ORDER_CANCELLED");
    }
    // Warn before buying groceries if the customer has a pending cancel request.
    if (nextStatus === "got_groceries" && latest.cancelRequested) {
      throw new Error("PENDING_CANCEL_REQUEST");
    }

    const updates: Record<string, unknown> = { status: nextStatus };

    if (nextStatus === "accepted") {
      updates.acceptedAt = latest.acceptedAt || nowLocal;
      if (options?.pauseCustomerCancel !== undefined) {
        updates.customerCancelPaused = options.pauseCustomerCancel;
        updates.customerCancelPausedNote = options.pauseCustomerCancel
          ? (options.pauseNote || "").trim()
          : "";
      }
    } else if (nextStatus === "got_groceries") {
      if (!latest.acceptedAt) updates.acceptedAt = nowLocal;
      updates.gotGroceriesAt = latest.gotGroceriesAt || nowLocal;
    } else if (nextStatus === "in_progress") {
      if (!latest.acceptedAt) updates.acceptedAt = nowLocal;
      if (!latest.gotGroceriesAt) updates.gotGroceriesAt = nowLocal;
      updates.inProgressAt = latest.inProgressAt || nowLocal;
    } else if (nextStatus === "completed") {
      if (!latest.acceptedAt) updates.acceptedAt = nowLocal;
      if (!latest.gotGroceriesAt) updates.gotGroceriesAt = nowLocal;
      if (!latest.inProgressAt) updates.inProgressAt = nowLocal;
      if (!latest.completedAt) updates.completedAt = nowLocal;
    }

    tx.update(orderRef, updates);
  }).catch((err) => {
    if (err instanceof Error && err.message === "ORDER_CANCELLED") {
      alert("This order was already cancelled.");
      return;
    }
    if (err instanceof Error && err.message === "PENDING_CANCEL_REQUEST") {
      alert(
        "This customer has a pending Cancellation Request. Please Approve or Decline the request before marking groceries purchased.",
      );
      return;
    }
    throw err;
  });
}

