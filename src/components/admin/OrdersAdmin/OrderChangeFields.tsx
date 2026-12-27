/**
 * @file Reusable optional change-log inputs rendered inside admin order edit
 * forms (`EditTimesForm`, `EditDiscountsForm`, `EditPaymentForm`).
 */
import { Lock, MessageSquare } from "lucide-react";
import { ORDER_CHANGE_REASONS } from "../../../lib/quickOptions";
import QuickOptionPicker from "../../shared/QuickOptionPicker";

export interface OrderChangeMetaState {
  reason: string;
  publicNote: string;
  privateNote: string;
}

interface OrderChangeFieldsProps {
  value: OrderChangeMetaState;
  onChange: (next: OrderChangeMetaState) => void;
}

/** Optional reason, customer-visible note, and private admin note for order updates. */
export default function OrderChangeFields({
  value,
  onChange,
}: OrderChangeFieldsProps) {
  return (
    <div className="border-t border-slate-200/80 pt-3 space-y-2.5">
      <p className="text-[11px] font-semibold text-slate-700">
        Record Why You Changed This Order (Optional)
      </p>

      <div className="grid gap-2.5 sm:grid-cols-3">
        <QuickOptionPicker
          label="Reason for Change"
          options={ORDER_CHANGE_REASONS}
          optionsKey="orderChangeReasons"
          value={value.reason}
          onChange={(reason) => onChange({ ...value, reason })}
          noneLabel="No reason"
          variant="select"
          placeholder="e.g., Customer sent updated timeline"
          accent="slate"
        />

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1 inline-flex items-center gap-1">
            <MessageSquare className="w-3 h-3 text-blue-600" />
            Note for Customer (Public)
          </label>
          <input
            type="text"
            value={value.publicNote}
            onChange={(e) => onChange({ ...value, publicNote: e.target.value })}
            placeholder="e.g., Delivery moved to 6 PM per call"
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1 inline-flex items-center gap-1">
            <Lock className="w-3 h-3 text-slate-500" />
            Private Note (Admin Only)
          </label>
          <input
            type="text"
            value={value.privateNote}
            onChange={(e) =>
              onChange({ ...value, privateNote: e.target.value })
            }
            placeholder="e.g., Confirmed w/ Rahul, Zelle ref #123"
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-slate-500"
          />
        </div>
      </div>
    </div>
  );
}
