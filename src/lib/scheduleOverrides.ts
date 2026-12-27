/**
 * @fileoverview Pure helpers for matching and resolving temporary or recurring
 * schedule overrides (`siteSettings/schedules`) on top of regular day-to-day
 * store settings and cancellation policy defaults.
 *
 * Precedence (highest wins):
 *   Specific dates (`once`) > Yearly (`yearly`) > Monthly (`monthly`) > Weekly (`weekly`) > Base Defaults
 */
import { parseDateSafe } from "./dateUtils";
import type { Order } from "../types/order";
import type {
  CancelMode,
  CancelPolicySettings,
  OperationsSettings,
  ScheduleOverrideRule,
  ScheduleRecurrence,
} from "../types/settings";

const RECURRENCE_PRIORITY: Record<ScheduleRecurrence, number> = {
  weekly: 1,
  monthly: 2,
  yearly: 3,
  once: 4,
};

const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const CANCEL_MODE_SHORT: Record<CancelMode, string> = {
  before_accept_only: "Before Accept Only",
  hybrid: "Hybrid Approval",
  call_only: "Call Only",
};

/** Formats a `Date` as local `YYYY-MM-DD`. */
export const formatLocalYmd = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

/** Returns today's local date as `YYYY-MM-DD`. */
export const getLocalTodayYmd = (): string => formatLocalYmd(new Date());

/** Extracts local `YYYY-MM-DD` from an order's delivery/event date. */
export const getOrderDateYmd = (
  order: Pick<Order, "deliveryDateTime" | "eventDate">,
): string => {
  const raw = order.deliveryDateTime || order.eventDate || "";
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  const parsed = parseDateSafe(raw);
  return parsed ? formatLocalYmd(parsed) : "";
};

/** Returns true if a single override rule applies to `dateYmd` (`YYYY-MM-DD`). */
export function doesRuleMatchDate(
  rule: ScheduleOverrideRule,
  dateYmd: string,
): boolean {
  if (!rule.enabled || !/^\d{4}-\d{2}-\d{2}$/.test(dateYmd)) return false;

  const year = Number(dateYmd.slice(0, 4));
  const month = Number(dateYmd.slice(5, 7));
  const day = Number(dateYmd.slice(8, 10));
  const mmdd = dateYmd.slice(5, 10);

  if (rule.recurrence === "once") {
    const start = rule.startDate || "";
    const end = rule.endDate || start;
    if (!start) return false;
    return dateYmd >= start && dateYmd <= end;
  }

  if (rule.recurrence === "weekly") {
    const days = rule.daysOfWeek || [];
    if (days.length === 0) return false;
    const weekday = new Date(year, month - 1, day).getDay();
    return days.includes(weekday);
  }

  if (rule.recurrence === "monthly") {
    const start = rule.dayStart ?? 0;
    const end = rule.dayEnd ?? start;
    if (start < 1 || start > 31 || end < 1 || end > 31) return false;
    // Support ranges that wrap around the end of a month (e.g., 28..3).
    return start <= end
      ? day >= start && day <= end
      : day >= start || day <= end;
  }

  if (rule.recurrence === "yearly") {
    const start = rule.monthDayStart || "";
    const end = rule.monthDayEnd || start;
    if (!/^\d{2}-\d{2}$/.test(start) || !/^\d{2}-\d{2}$/.test(end)) {
      return false;
    }
    // Support ranges that wrap around New Year (e.g., 12-20..01-05).
    return start <= end
      ? mmdd >= start && mmdd <= end
      : mmdd >= start || mmdd <= end;
  }

  return false;
}

/** Returns enabled rules matching `dateYmd`, sorted lowest-to-highest precedence. */
export function getMatchingRules(
  rules: ScheduleOverrideRule[],
  dateYmd: string,
): ScheduleOverrideRule[] {
  return rules
    .filter((r) => doesRuleMatchDate(r, dateYmd))
    .sort(
      (a, b) =>
        RECURRENCE_PRIORITY[a.recurrence] - RECURRENCE_PRIORITY[b.recurrence],
    );
}

/** Computes effective `OperationsSettings` for `dateYmd`, preserving defaults for unset fields. */
export function getEffectiveOperations(
  baseOps: OperationsSettings,
  rules: ScheduleOverrideRule[],
  dateYmd: string,
): OperationsSettings {
  if (!dateYmd || rules.length === 0) return baseOps;
  const matched = getMatchingRules(rules, dateYmd);
  if (matched.length === 0) return baseOps;

  const merged: OperationsSettings = { ...baseOps };
  for (const rule of matched) {
    const o = rule.operationsOverrides;
    if (typeof o.deliveryFee === "number") merged.deliveryFee = o.deliveryFee;
    if (typeof o.freeDeliveryOver === "number") {
      merged.freeDeliveryOver = o.freeDeliveryOver;
    }
    if (typeof o.deliveryMinOrder === "number") {
      merged.deliveryMinOrder = o.deliveryMinOrder;
    }
    if (typeof o.defaultLeadTimeDays === "number") {
      merged.defaultLeadTimeDays = o.defaultLeadTimeDays;
    }
    if (typeof o.maxOrdersPerDay === "number") {
      merged.maxOrdersPerDay = o.maxOrdersPerDay;
    }
    if (typeof o.pauseNewOrders === "boolean") {
      merged.pauseNewOrders = o.pauseNewOrders;
    }
    if (typeof o.announcementEnabled === "boolean") {
      merged.announcementEnabled = o.announcementEnabled;
    }
    if (typeof o.announcementMessage === "string" && o.announcementMessage.trim()) {
      merged.announcementMessage = o.announcementMessage.trim();
      if (o.announcementEnabled === undefined) {
        merged.announcementEnabled = true;
      }
    }
  }
  return merged;
}

/** Computes effective `CancelPolicySettings` for `dateYmd`, preserving defaults for unset fields. */
export function getEffectivePolicy(
  basePolicy: CancelPolicySettings,
  rules: ScheduleOverrideRule[],
  dateYmd: string,
): CancelPolicySettings {
  if (!dateYmd || rules.length === 0) return basePolicy;
  const matched = getMatchingRules(rules, dateYmd);
  if (matched.length === 0) return basePolicy;

  const merged: CancelPolicySettings = { ...basePolicy };
  for (const rule of matched) {
    const p = rule.policyOverrides;
    if (p.cancelMode) merged.cancelMode = p.cancelMode;
    if (typeof p.maxSelfCancelTotal === "number") {
      merged.maxSelfCancelTotal = p.maxSelfCancelTotal;
    }
    if (typeof p.minHoursBeforeEventForSelfCancel === "number") {
      merged.minHoursBeforeEventForSelfCancel =
        p.minHoursBeforeEventForSelfCancel;
    }
  }
  return merged;
}

/** Human-readable schedule summary for a rule card or customer policy notice. */
export function describeRuleSchedule(rule: ScheduleOverrideRule): string {
  if (rule.recurrence === "once") {
    const start = rule.startDate || "?";
    const end = rule.endDate || start;
    return start === end ? `Date: ${start}` : `Dates: ${start} to ${end}`;
  }
  if (rule.recurrence === "weekly") {
    const days = [...(rule.daysOfWeek || [])].sort((a, b) => a - b);
    if (days.length === 0) return "Weekly (no days selected)";
    return `Every ${days.map((d) => WEEKDAY_SHORT[d] || d).join(", ")}`;
  }
  if (rule.recurrence === "monthly") {
    const start = rule.dayStart ?? 1;
    const end = rule.dayEnd ?? start;
    return start === end
      ? `Monthly: Day ${start}`
      : `Monthly: Days ${start}–${end}`;
  }
  const start = rule.monthDayStart || "01-01";
  const end = rule.monthDayEnd || start;
  return start === end
    ? `Every year: ${start}`
    : `Every year: ${start} to ${end}`;
}

/** Short summary pills describing every field overridden by a rule. */
export function describeRuleOverrides(rule: ScheduleOverrideRule): string[] {
  const tags: string[] = [];
  const o = rule.operationsOverrides;
  const p = rule.policyOverrides;

  if (typeof o.deliveryFee === "number") {
    tags.push(`Delivery: $${o.deliveryFee.toFixed(2)}`);
  }
  if (typeof o.freeDeliveryOver === "number") {
    tags.push(
      o.freeDeliveryOver > 0
        ? `Free Deliv: $${o.freeDeliveryOver.toFixed(0)}+`
        : "Free Deliv: Never",
    );
  }
  if (typeof o.deliveryMinOrder === "number") {
    tags.push(`Deliv Min: $${o.deliveryMinOrder.toFixed(0)}`);
  }
  if (typeof o.defaultLeadTimeDays === "number") {
    tags.push(`Lead Time: ${o.defaultLeadTimeDays}d`);
  }
  if (typeof o.maxOrdersPerDay === "number") {
    tags.push(
      o.maxOrdersPerDay > 0
        ? `Max/Day: ${o.maxOrdersPerDay}`
        : "Max/Day: Unlimited",
    );
  }
  if (o.pauseNewOrders) tags.push("Pause Orders");
  if (o.announcementMessage) tags.push(`Banner: "${o.announcementMessage}"`);

  if (p.cancelMode) tags.push(`Cancel: ${CANCEL_MODE_SHORT[p.cancelMode]}`);
  if (typeof p.maxSelfCancelTotal === "number") {
    tags.push(`Max Cancel $: $${p.maxSelfCancelTotal.toFixed(0)}`);
  }
  if (typeof p.minHoursBeforeEventForSelfCancel === "number") {
    tags.push(`Min Notice: ${p.minHoursBeforeEventForSelfCancel}h`);
  }

  return tags;
}

/** Customer-facing phrases describing ONLY cancellation policy overrides (no internal kitchen settings). */
export function describePolicyOverridesOnly(
  rule: ScheduleOverrideRule,
): string[] {
  const notes: string[] = [];
  const p = rule.policyOverrides;

  if (p.cancelMode === "call_only") {
    notes.push("Call us to cancel");
  } else if (p.cancelMode === "before_accept_only") {
    notes.push("Online cancel available only before order acceptance");
  } else if (p.cancelMode === "hybrid") {
    notes.push("Cancel request available after acceptance");
  }
  if (typeof p.maxSelfCancelTotal === "number") {
    notes.push(`Online cancel limit: under $${p.maxSelfCancelTotal.toFixed(0)}`);
  }
  if (typeof p.minHoursBeforeEventForSelfCancel === "number") {
    notes.push(`Within ${p.minHoursBeforeEventForSelfCancel} hours requires a call`);
  }
  return notes;
}

/** Returns true when a rule overrides at least one cancellation policy field. */
export const hasPolicyOverride = (rule: ScheduleOverrideRule): boolean => {
  const p = rule.policyOverrides;
  return Boolean(
    p.cancelMode ||
      typeof p.maxSelfCancelTotal === "number" ||
      typeof p.minHoursBeforeEventForSelfCancel === "number",
  );
};
