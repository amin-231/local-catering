/**
 * Local address helpers and re-exported shared utilities for CustomersAdmin.
 */
import type { CustomerAddress } from "../../../types/customer";
export {
  getCustomerAddresses,
  getGoogleMapsSearchUrl,
} from "../../../lib/customerAddresses";
export { formatDateTime } from "../../../lib/dateUtils";
export {
  ORDER_STATUS_META as STATUS_META,
  sortOrders as sortCustomerOrders,
} from "../../../lib/orderMeta";

/** Generates a locally unique client-side ID for a customer address row. */
export const makeAddressId = () =>
  `addr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

/**
 * Trims fields, fills in missing IDs/labels with defaults ("Address"),
 * and drops rows whose address string is empty.
 */
export const cleanAddresses = (list: CustomerAddress[]): CustomerAddress[] =>
  list
    .map((a) => ({
      id: a.id || makeAddressId(),
      label: a.label.trim() || "Address",
      address: a.address.trim(),
    }))
    .filter((a) => a.address.length > 0);
