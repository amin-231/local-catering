/**
 * Local-timezone-safe date parsing, formatting, and sorting utilities.
 * Prevents `YYYY-MM-DD` date-only strings from shifting back a day in negative UTC offsets.
 */
import { Timestamp } from "firebase/firestore";

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/** Returns the current local date and time formatted for `<input type="datetime-local">`. */
export const getNowLocalDateTime = (): string => {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
};

/**
 * Parses a Firestore Timestamp, date-only string, ISO string, or Date into a local `Date`.
 * Returns `null` when empty or invalid.
 */
export const parseDateSafe = (value?: unknown): Date | null => {
  if (!value) return null;
  if (value instanceof Timestamp) return value.toDate();
  if (typeof value === "string" && DATE_ONLY_REGEX.test(value.trim())) {
    // Construct using local year/month/day so `YYYY-MM-DD` isn't treated as UTC midnight.
    const [year, month, day] = value.trim().split("-").map(Number);
    const localDate = new Date(year, month - 1, day);
    return Number.isNaN(localDate.getTime()) ? null : localDate;
  }
  const date = new Date(value as string | number | Date);
  return Number.isNaN(date.getTime()) ? null : date;
};

/** Converts any supported date/timestamp value into a `YYYY-MM-DDTHH:mm` input string. */
export const toDateTimeLocalValue = (value?: unknown): string => {
  if (!value) return "";
  if (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)
  ) {
    return value.slice(0, 16);
  }
  const date = parseDateSafe(value);
  if (!date) return "";
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
};

/**
 * Formats a date or timestamp for display.
 * Date-only values omit the time portion; full timestamps include hour and minute.
 */
export const formatDateTime = (value?: unknown): string | null => {
  if (!value) return null;
  const isDateOnly =
    typeof value === "string" && DATE_ONLY_REGEX.test(value.trim());
  const date = parseDateSafe(value);
  if (!date) return null;

  if (isDateOnly) {
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

/** Returns a numeric epoch timestamp for sorting, pushing missing/invalid dates to the end. */
export const getSortTimestamp = (raw?: unknown): number => {
  const date = parseDateSafe(raw);
  return date ? date.getTime() : Number.MAX_SAFE_INTEGER;
};
