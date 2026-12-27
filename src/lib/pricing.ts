/**
 * Shared graduated bulk-tier pricing calculator.
 * Ensures the public menu, checkout summary, and admin order builder compute identical totals.
 */
import type { MenuItem } from "../types/menu";
import { roundMoney } from "./siteSettings";

/**
 * Calculates total cost, average effective unit price, human-readable bracket breakdown,
 * and savings versus charging the base unit price for every unit.
 */
export const calculateTieredPricing = (item: MenuItem, qty: number) => {
  const base = item.price ?? 0;
  if (qty <= 0) {
    return {
      total: 0,
      effectiveUnitPrice: base,
      breakdown: "",
      savings: 0,
    };
  }

  const tiers = [...(item.priceTiers || [])]
    .filter((t) => t.minQty > 0)
    .sort((a, b) => a.minQty - b.minQty);

  if (tiers.length === 0) {
    return {
      total: roundMoney(qty * base),
      effectiveUnitPrice: roundMoney(base),
      breakdown: "",
      savings: 0,
    };
  }

  // Graduated brackets: e.g., if tier 1 starts at 11 @ $7,
  // units 1..10 stay at base price and only units 11..qty get $7.
  let remaining = qty;
  let total = 0;
  const parts: string[] = [];

  const firstTierStart = tiers[0].minQty;
  if (firstTierStart > 1) {
    const count = Math.min(remaining, firstTierStart - 1);
    if (count > 0) {
      total += count * base;
      parts.push(`${count} @ $${base.toFixed(2)}`);
      remaining -= count;
    }
  }

  for (let i = 0; i < tiers.length && remaining > 0; i++) {
    const currentTier = tiers[i];
    const nextTier = tiers[i + 1];
    // Each bracket spans up to the next tier's starting quantity (or consumes all remaining).
    const bracketCap = nextTier
      ? nextTier.minQty - currentTier.minQty
      : remaining;
    const count = Math.min(remaining, bracketCap);
    if (count > 0) {
      total += count * currentTier.unitPrice;
      parts.push(`${count} @ $${currentTier.unitPrice.toFixed(2)}`);
      remaining -= count;
    }
  }

  const roundedTotal = roundMoney(total);
  const regularTotal = qty * base;
  const savings = roundMoney(Math.max(0, regularTotal - roundedTotal));
  const effectiveUnitPrice = roundMoney(roundedTotal / qty);

  return {
    total: roundedTotal,
    effectiveUnitPrice,
    // Show breakdown string only when quantity crosses more than one pricing bracket.
    breakdown: parts.length > 1 ? parts.join(" + ") : "",
    savings,
  };
};
