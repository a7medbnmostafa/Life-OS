import {
  differenceInCalendarDays,
  endOfDay,
  format,
  isSameDay,
  isValid,
  setDay,
  startOfDay,
  startOfWeek,
  endOfWeek,
} from "date-fns";
import { TZDate } from "@date-fns/tz/date";
import { ar } from "date-fns/locale/ar";
import { enUS } from "date-fns/locale/en-US";

/**
 * LifeOS centralized date/time utilities.
 *
 * All date logic lives here so future features (Planning, Tasks, Habits, ...)
 * share one source of truth. Nothing about dates is hardcoded in components
 * or services.
 *
 * Timezone handling:
 *   - The application time zone is Africa/Cairo (configurable via APP_TIMEZONE).
 *   - All calendar math (start/end of day, week boundaries) is performed in
 *     that time zone using TZDate (@date-fns/tz), so there are no accidental
 *     UTC/local shifts.
 *   - Timestamps in future API contracts are ISO 8601 strings in UTC (Z).
 *     Conversion to/from UTC is a trivial `toISOString()` / `new Date(iso)`
 *     because the Date value always holds an absolute instant; only the
 *     calendar-field interpretation changes with the time zone.
 *
 * Approved rules (Phase 0):
 *   - A day begins at 00:00:00.000 and ends at 23:59:59.999.
 *   - The week starts on Friday and ends on Thursday.
 *   - Friday is the weekly review and planning boundary.
 *   - Default currency: EGP.
 *   - Initial application time zone: Africa/Cairo.
 */

/** Default application time zone (IANA name). Centralized and configurable. */
export const APP_TIMEZONE = "Africa/Cairo";

/** Default application currency. */
export const DEFAULT_CURRENCY = "EGP";

/** Build a TZDate (timezone-aware Date) in the application time zone. */
function toTZDate(date: Date): TZDate {
  return TZDate.tz(APP_TIMEZONE, date);
}

/**
 * dayStart — return a Date at 00:00:00.000 in the configured local time zone.
 * Preserves the calendar day without accidental UTC shifts.
 */
export function dayStart(date: Date): Date {
  return startOfDay(toTZDate(date));
}

/**
 * dayEnd — return a Date at 23:59:59.999 in the configured local time zone.
 */
export function dayEnd(date: Date): Date {
  return endOfDay(toTZDate(date));
}

/**
 * weekStart — return the Friday that begins the week containing `date`.
 * The week runs Friday → Thursday.
 */
export function weekStart(date: Date): Date {
  return startOfWeek(toTZDate(date), {
    weekStartsOn: 5, // Friday
  });
}

/**
 * weekEnd — return the Thursday that ends the week containing `date`.
 */
export function weekEnd(date: Date): Date {
  return endOfWeek(toTZDate(date), {
    weekStartsOn: 5, // Friday
  });
}

/**
 * Is the given date a Friday (the weekly boundary)?
 */
export function isFriday(date: Date): boolean {
  return date.getUTCDay() === 5;
}

/**
 * Get the ISO week-style label for a Friday-based week, e.g. "2026-W03".
 * Useful for grouping daily plans by week.
 */
export function weekLabel(date: Date): string {
  const start = weekStart(date);
  const year = start.getUTCFullYear();
  // Find the first Friday of the year (in UTC terms of the TZDate).
  const jan1 = new Date(Date.UTC(year, 0, 1));
  const firstFriday = setDay(jan1, 5);
  const daysDiff = differenceInCalendarDays(start, firstFriday);
  const weekNumber = Math.floor(daysDiff / 7) + 1;
  return `${year}-W${String(weekNumber).padStart(2, "0")}`;
}

/**
 * Format a date for display, locale-aware (en / ar), in the app time zone.
 */
export function formatDate(
  date: Date,
  options: { locale?: "en" | "ar"; pattern?: string } = {}
): string {
  const { locale = "en", pattern = "MMM d, yyyy" } = options;
  return format(toTZDate(date), pattern, {
    locale: locale === "ar" ? ar : enUS,
  });
}

/**
 * Check whether two dates fall on the same local calendar day (ignoring time),
 * in the app time zone.
 */
export function isSameLocalDay(dateA: Date, dateB: Date): boolean {
  return isSameDay(toTZDate(dateA), toTZDate(dateB));
}

/**
 * Validate that a value is a real Date (not Invalid Date).
 */
export function isValidDate(date: unknown): date is Date {
  return date instanceof Date && isValid(date);
}

/**
 * Convert a Date to a UTC ISO string suitable for API payloads.
 */
export function toLocalISOString(date: Date): string {
  return date.toISOString();
}

/**
 * Parse a UTC ISO string (from API) into a Date (absolute instant).
 */
export function fromLocalISOString(iso: string): Date {
  return new Date(iso);
}

export type { Locale } from "date-fns";
