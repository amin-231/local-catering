/**
 * @file Inline editor panel for manually overriding an order's lifecycle and
 * delivery/pick-up timestamps.
 */
import { useState, type FormEvent } from "react";
import { Check, X } from "lucide-react";
import type { Order } from "../../../types/order";
import OrderChangeFields, {
  type OrderChangeMetaState,
} from "./OrderChangeFields";
import { saveOrderTimes } from "./orderActions";
import { toDateTimeLocalValue } from "./orderUtils";

interface EditTimesFormProps {
  order: Order;
  isDelivery: boolean;
  onClose: () => void;
}

/**
 * Renders datetime-local inputs to edit all tracked timestamps on an order.
 *
 * Saving also updates `eventDate` from the delivery/pick-up date (falling back
 * to `orderDateTime`) via `saveOrderTimes`.
 *
 * @param props.order - Order whose timestamps are being edited.
 * @param props.isDelivery - Controls whether the fulfillment field reads "Delivery Time" or "Pick-up Time".
 * @param props.onClose - Closes the inline edit panel after save or cancel.
 */
export default function EditTimesForm({
  order,
  isDelivery,
  onClose,
}: EditTimesFormProps) {
  // Seed inputs with datetime-local formatted strings derived from stored timestamps.
  const [editOrderDateTime, setEditOrderDateTime] = useState(() =>
    toDateTimeLocalValue(order.orderDateTime),
  );
  const [editAcceptedAt, setEditAcceptedAt] = useState(() =>
    toDateTimeLocalValue(order.acceptedAt),
  );
  const [editGotGroceriesAt, setEditGotGroceriesAt] = useState(() =>
    toDateTimeLocalValue(order.gotGroceriesAt),
  );
  const [editInProgressAt, setEditInProgressAt] = useState(() =>
    toDateTimeLocalValue(order.inProgressAt),
  );
  const [editCompletedAt, setEditCompletedAt] = useState(() =>
    toDateTimeLocalValue(order.completedAt),
  );
  const [editDeliveryDateTime, setEditDeliveryDateTime] = useState(() =>
    toDateTimeLocalValue(order.deliveryDateTime),
  );
  const [changeMeta, setChangeMeta] = useState<OrderChangeMetaState>({
    reason: "",
    publicNote: "",
    privateNote: "",
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await saveOrderTimes(
      order,
      {
        orderDateTime: editOrderDateTime,
        acceptedAt: editAcceptedAt,
        gotGroceriesAt: editGotGroceriesAt,
        inProgressAt: editInProgressAt,
        completedAt: editCompletedAt,
        deliveryDateTime: editDeliveryDateTime,
      },
      changeMeta,
    );
    onClose();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg bg-amber-50/60 border border-amber-200 p-4 space-y-3"
    >
      <p className="text-xs font-semibold text-slate-800">
        Manually Edit Order Timestamps
      </p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Ordered On
          </label>
          <input
            type="datetime-local"
            value={editOrderDateTime}
            onChange={(e) => setEditOrderDateTime(e.target.value)}
            className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Accepted On
          </label>
          <input
            type="datetime-local"
            value={editAcceptedAt}
            onChange={(e) => setEditAcceptedAt(e.target.value)}
            className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Got Needed Groceries On
          </label>
          <input
            type="datetime-local"
            value={editGotGroceriesAt}
            onChange={(e) => setEditGotGroceriesAt(e.target.value)}
            className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            In Process On
          </label>
          <input
            type="datetime-local"
            value={editInProgressAt}
            onChange={(e) => setEditInProgressAt(e.target.value)}
            className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Completed On
          </label>
          <input
            type="datetime-local"
            value={editCompletedAt}
            onChange={(e) => setEditCompletedAt(e.target.value)}
            className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            {isDelivery ? "Delivery Time" : "Pick-up Time"}
          </label>
          <input
            type="datetime-local"
            value={editDeliveryDateTime}
            onChange={(e) => setEditDeliveryDateTime(e.target.value)}
            className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs"
          />
        </div>
      </div>
      <OrderChangeFields value={changeMeta} onChange={setChangeMeta} />
      <div className="flex items-center gap-2">
        <button
          type="submit"
          className="inline-flex items-center gap-1 rounded-md bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-700 cursor-pointer"
        >
          <Check className="w-3.5 h-3.5" />
          Save Times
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
