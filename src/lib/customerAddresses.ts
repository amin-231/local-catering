/**
 * Shared helpers for normalizing customer delivery addresses and generating map links.
 */
import type { Customer, CustomerAddress } from "../types/customer";

/**
 * Merges unique, non-empty addresses from `customer.addresses`, the legacy single
 * `customer.address` field, and customer-created checkout `profiles`.
 */
export const getCustomerAddresses = (
  customer?: Customer | null,
): CustomerAddress[] => {
  if (!customer) return [];

  const result: CustomerAddress[] = [];
  const seen = new Set<string>();

  // Deduplicate case-insensitively on the trimmed street address.
  const pushUnique = (id: string, label: string, address?: string) => {
    const trimmed = address?.trim();
    if (!trimmed) return;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    result.push({ id, label: label.trim() || "Address", address: trimmed });
  };

  if (customer.addresses && customer.addresses.length > 0) {
    for (const addr of customer.addresses) {
      pushUnique(addr.id, addr.label, addr.address);
    }
  }

  if (customer.address) {
    pushUnique("legacy", "Primary", customer.address);
  }

  if (customer.profiles && customer.profiles.length > 0) {
    for (const prof of customer.profiles) {
      pushUnique(`prof_${prof.id}`, prof.label, prof.address);
    }
  }

  return result;
};

/** Builds a Google Maps search URL that opens the given street address in a new tab. */
export const getGoogleMapsSearchUrl = (address: string): string =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

/**
 * Keeps `customer.addresses` aligned with the active default profile address:
 * updates the first entry if present, or creates a primary entry if empty.
 */
export const syncPrimaryAddress = (
  existingAddresses: CustomerAddress[] | undefined,
  nextAddress: string,
  label = "Primary",
): CustomerAddress[] => {
  const trimmed = nextAddress.trim();
  const list = [...(existingAddresses || [])];

  if (!trimmed) return list;

  if (list.length === 0) {
    return [{ id: "default", label: label.trim() || "Primary", address: trimmed }];
  }

  // If the address already exists anywhere in the list, keep the list deduplicated.
  const existingIdx = list.findIndex(
    (a) => a.address.trim().toLowerCase() === trimmed.toLowerCase(),
  );
  if (existingIdx === 0) return list;
  if (existingIdx > 0) {
    const [match] = list.splice(existingIdx, 1);
    return [match, ...list];
  }

  list[0] = {
    ...list[0],
    label: list[0].label || label.trim() || "Primary",
    address: trimmed,
  };
  return list;
};
