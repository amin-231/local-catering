/**
 * @file Inline editor panel for updating an order's payment status, method,
 * and recorded deposit amount.
 */
import { useState, type FormEvent } from "react";
import { Check, X } from "lucide-react";
import type { Order, PaymentMethod, PaymentStatus } from "../../../types/order";
import OrderChangeFields, {
  type OrderChangeMetaState,
} from "./OrderChangeFields";
import { saveOrderPayment } from "./orderActions";
import {
  getDisplayedDeposit,
  PAYMENT_METHODS,
  PAYMENT_STATUS_OPTIONS,
} from "./orderUtils";

interface EditPaymentFormProps {
  order: Order;
  onClose: () => void;
}

/**
 * Renders the inline payment editing form for an existing order card.
 *
 * The deposit input is only editable when `paymentStatus` is `"deposit_paid"`;
 * `"unpaid"` displays 0 and `"paid"` displays the full order total.
 *
 * @param props.order - Order whose payment fields are being edited.
 * @param props.onClose - Closes the inline edit panel after save or cancel.
 */
export default function EditPaymentForm({
  order,
  onClose,
}: EditPaymentFormProps) {
  const [editPaymentStatus, setEditPaymentStatus] = useState<PaymentStatus>(
    () => order.paymentStatus || "unpaid",
  );
  const [editDepositAmount, setEditDepositAmount] = useState(() =>
    order.depositAmount !== undefined ? String(order.depositAmount) : "",
  );
  const [editPaymentMethod, setEditPaymentMethod] = useState<PaymentMethod>(
    () => order.paymentMethod || "zelle",
  );
  const [changeMeta, setChangeMeta] = useState<OrderChangeMetaState>({
    reason: "",
    publicNote: "",
    privateNote: "",
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await saveOrderPayment(
      order,
      editPaymentStatus,
      editDepositAmount,
      editPaymentMethod,
      changeMeta,
    );
    onClose();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg bg-emerald-50/60 border border-emerald-200 p-4 space-y-3"
    >
      <p className="text-xs font-semibold text-slate-800">
        Update Payment for Order (${order.totalAmount.toFixed(2)})
      </p>
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Payment Status
          </label>
          <select
            value={editPaymentStatus}
            onChange={(e) =>
              setEditPaymentStatus(e.target.value as PaymentStatus)
            }
            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          >
            {PAYMENT_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Payment Method
          </label>
          <select
            value={editPaymentMethod}
            onChange={(e) =>
              setEditPaymentMethod(e.target.value as PaymentMethod)
            }
            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          >
            {PAYMENT_METHODS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Deposit Paid ($)
          </label>
          {/* Derived display value mirrors 0 for unpaid and order total for paid. */}
          <input
            type="number"
            min="0"
            step="0.01"
            disabled={editPaymentStatus !== "deposit_paid"}
            value={getDisplayedDeposit(
              editPaymentStatus,
              order.totalAmount,
              editDepositAmount,
            )}
            onChange={(e) => setEditDepositAmount(e.target.value)}
            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs disabled:bg-slate-100"
          />
        </div>
      </div>
      <OrderChangeFields value={changeMeta} onChange={setChangeMeta} />
      <div className="flex items-center gap-2">
        <button
          type="submit"
          className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 cursor-pointer"
        >
          <Check className="w-3.5 h-3.5" />
          Save Payment
        </button>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          Cancel
        </button>
      </div>
    </form>
  );
}
