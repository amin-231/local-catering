/**
 * @fileoverview Unit tests for dietary tag normalization, custom option merging,
 * and local-timezone-safe date parsing.
 */
import { describe, expect, it } from "vitest";
import { parseDateSafe, toDateTimeLocalValue } from "../dateUtils";
import {
  DIETARY_TAG_OPTIONS,
  mergeQuickOptions,
  normalizeDietaryTagKey,
} from "../quickOptions";

describe("quickOptions helpers", () => {
  it("normalizes optional and permanent dietary tags to the same key", () => {
    expect(normalizeDietaryTagKey("Vegan")).toBe("vegan");
    expect(normalizeDietaryTagKey("Can be made Vegan")).toBe("vegan");
    expect(normalizeDietaryTagKey("Gluten-Free option")).toBe("gluten-free");
  });

  it("merges built-in defaults and custom options without duplicates", () => {
    const merged = mergeQuickOptions(["Vegan", "Vegetarian"], ["vegan", "Keto"]);
    expect(merged).toEqual(["Vegan", "Vegetarian", "Keto"]);
  });

  it("uses neutral default dietary tags", () => {
    expect(DIETARY_TAG_OPTIONS).toContain("Vegetarian");
    expect(DIETARY_TAG_OPTIONS).toContain("Vegan");
    expect(DIETARY_TAG_OPTIONS).toContain("Gluten-Free");
  });
});

describe("dateUtils", () => {
  it("parses date-only strings in local time without shifting back a day", () => {
    const d = parseDateSafe("2026-07-04");
    expect(d).not.toBeNull();
    expect(d!.getFullYear()).toBe(2026);
    expect(d!.getMonth()).toBe(6);
    expect(d!.getDate()).toBe(4);
  });

  it("returns null for empty or invalid date values", () => {
    expect(parseDateSafe("")).toBeNull();
    expect(parseDateSafe("not-a-date")).toBeNull();
    expect(toDateTimeLocalValue("2026-07-04T15:30:00")).toBe("2026-07-04T15:30");
  });
});
