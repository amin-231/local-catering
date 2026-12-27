/**
 * @fileoverview Unit tests for scheduled date matching (incl. month/year wrapping)
 * and override precedence (`once > yearly > monthly > weekly > defaults`).
 */
import { describe, expect, it } from "vitest";
import { CANCEL_POLICY } from "../cancelPolicy";
import {
  doesRuleMatchDate,
  getEffectiveOperations,
  getEffectivePolicy,
} from "../scheduleOverrides";
import { DEFAULT_OPERATIONS_SETTINGS } from "../siteSettings";
import type { ScheduleOverrideRule } from "../../types/settings";

const makeRule = (overrides: Partial<ScheduleOverrideRule>): ScheduleOverrideRule => ({
  id: "r1",
  name: "Rule",
  enabled: true,
  recurrence: "once",
  operationsOverrides: {},
  policyOverrides: {},
  ...overrides,
});

describe("doesRuleMatchDate", () => {
  it("matches specific date ranges and respects enabled flag", () => {
    const rule = makeRule({
      recurrence: "once",
      startDate: "2026-12-24",
      endDate: "2026-12-26",
    });
    expect(doesRuleMatchDate(rule, "2026-12-25")).toBe(true);
    expect(doesRuleMatchDate(rule, "2026-12-27")).toBe(false);
    expect(doesRuleMatchDate({ ...rule, enabled: false }, "2026-12-25")).toBe(false);
  });

  it("handles monthly wrap-around ranges (e.g., 28th to 3rd)", () => {
    const rule = makeRule({ recurrence: "monthly", dayStart: 28, dayEnd: 3 });
    expect(doesRuleMatchDate(rule, "2026-03-29")).toBe(true);
    expect(doesRuleMatchDate(rule, "2026-04-02")).toBe(true);
    expect(doesRuleMatchDate(rule, "2026-04-15")).toBe(false);
  });

  it("handles yearly wrap-around ranges across New Year (12-20 to 01-05)", () => {
    const rule = makeRule({
      recurrence: "yearly",
      monthDayStart: "12-20",
      monthDayEnd: "01-05",
    });
    expect(doesRuleMatchDate(rule, "2026-12-31")).toBe(true);
    expect(doesRuleMatchDate(rule, "2027-01-02")).toBe(true);
    expect(doesRuleMatchDate(rule, "2027-06-15")).toBe(false);
  });
});

describe("override precedence", () => {
  it("applies once > yearly > monthly > weekly > defaults", () => {
    const rules: ScheduleOverrideRule[] = [
      makeRule({
        id: "weekly",
        recurrence: "weekly",
        daysOfWeek: [6], // Saturday
        operationsOverrides: { deliveryFee: 15, maxOrdersPerDay: 5 },
      }),
      makeRule({
        id: "monthly",
        recurrence: "monthly",
        dayStart: 1,
        dayEnd: 31,
        operationsOverrides: { deliveryFee: 20 },
      }),
      makeRule({
        id: "once",
        recurrence: "once",
        startDate: "2026-06-06", // Saturday
        operationsOverrides: { deliveryFee: 40 },
        policyOverrides: { cancelMode: "call_only" },
      }),
    ];

    const ops = getEffectiveOperations(DEFAULT_OPERATIONS_SETTINGS, rules, "2026-06-06");
    expect(ops.deliveryFee).toBe(40);
    expect(ops.maxOrdersPerDay).toBe(5); // inherited from weekly where unset

    const pol = getEffectivePolicy(CANCEL_POLICY, rules, "2026-06-06");
    expect(pol.cancelMode).toBe("call_only");
  });
});
