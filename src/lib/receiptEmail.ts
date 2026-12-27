/**
 * @fileoverview Client helper for sending a customer PDF receipt through a
 * dedicated backend email endpoint (never via `mailto:` or the owner's personal email).
 *
 * Configure `VITE_RECEIPT_EMAIL_ENDPOINT` in `.env.local` to point at a Cloud Function
 * or serverless route backed by Resend, SendGrid, Postmark, or SMTP using a dedicated
 * sender address (for example `receipts@yourdomain.com`).
 */
import { getOrderNumber, getOrderTotals } from "./orderMeta";
import type { Order } from "../types/order";
import type { BusinessInfo } from "../types/settings";

const RECEIPT_EMAIL_ENDPOINT = (
  import.meta.env.VITE_RECEIPT_EMAIL_ENDPOINT as string | undefined
)?.trim();

/** Returns true when a backend email-sending endpoint is configured. */
export const isReceiptEmailConfigured = (): boolean =>
  Boolean(RECEIPT_EMAIL_ENDPOINT);

export interface SendReceiptResult {
  ok: boolean;
  message: string;
}

/**
 * POSTs structured order & business data to the configured backend endpoint so
 * the server can render a PDF receipt and email it from a dedicated sender address.
 */
export async function sendReceiptEmail(params: {
  to: string;
  order: Order;
  businessInfo: BusinessInfo;
}): Promise<SendReceiptResult> {
  const { to, order, businessInfo } = params;
  const recipient = to.trim();

  if (!recipient || !recipient.includes("@")) {
    return { ok: false, message: "Please enter a valid customer email address." };
  }

  if (!RECEIPT_EMAIL_ENDPOINT) {
    return {
      ok: false,
      message:
        "Automated business-email delivery is not connected yet. To send PDF receipts without using your personal email, connect a backend sender (Resend, SendGrid, or Firebase Trigger Email extension) and set VITE_RECEIPT_EMAIL_ENDPOINT in .env.local. In the meantime, click Print / Save PDF to save the file.",
    };
  }

  const orderNumber = getOrderNumber(order);
  const {
    subtotal,
    finalDiscount,
    deliveryFee,
    taxAmount,
    depositPaid,
    remainingBalance,
  } = getOrderTotals(order);

  // Build an intentionally sanitized payload (never includes internal `orderDiscountNote`).
  const payload = {
    to: recipient,
    subject: `Your ${businessInfo.businessName || "Local Catering"} Receipt — #${orderNumber}`,
    orderNumber,
    businessInfo,
    order: {
      id: order.id,
      orderNumber,
      status: order.status,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      fulfillmentType: order.fulfillmentType,
      deliveryAddressLabel: order.deliveryAddressLabel || "",
      deliveryAddress: order.deliveryAddress || "",
      orderDateTime: order.orderDateTime || order.eventDate,
      deliveryDateTime: order.deliveryDateTime || order.eventDate,
      paymentMethod: order.paymentMethod || "zelle",
      paymentStatus: order.paymentStatus || "unpaid",
      subtotal,
      finalDiscount,
      deliveryFee,
      taxAmount,
      totalAmount: order.totalAmount,
      depositPaid,
      remainingBalance,
      notes: order.notes || "",
      spiceLevel: order.spiceLevel || "",
      cancelledAt: order.cancelledAt || null,
      cancelReason: order.cancelReason || "",
      depositForfeited: Boolean(order.depositForfeited),
      items: order.items.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        priceUnit: item.priceUnit,
        basePrice: item.basePrice,
        appliedUnitPrice: item.appliedUnitPrice,
        tierBreakdown: item.tierBreakdown || "",
        tierSavings: item.tierSavings ?? 0,
        itemDiscount: item.itemDiscount ?? 0,
        isTaxable: Boolean(item.isTaxable),
        selectedOptionalTags: item.selectedOptionalTags || [],
        spiceLevel: item.spiceLevel || "",
        lineTotal: item.lineTotal,
      })),
    },
  };

  try {
    const res = await fetch(RECEIPT_EMAIL_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return {
        ok: false,
        message: text
          ? `Email service returned an error: ${text}`
          : `Email service returned HTTP ${res.status}.`,
      };
    }

    return {
      ok: true,
      message: `Receipt #${orderNumber} sent to ${recipient}.`,
    };
  } catch (err) {
    console.error("Receipt email error:", err);
    return {
      ok: false,
      message:
        "Could not reach the receipt email service. Please check VITE_RECEIPT_EMAIL_ENDPOINT and try again.",
    };
  }
}
