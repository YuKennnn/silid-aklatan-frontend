import { DEFAULT_BORROW_DAYS, MAX_DUE_DAYS, PHILIPPINE_TIMEZONE } from "./constants";

const manilaDatePartsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: PHILIPPINE_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const manilaDateDisplayFormatter = new Intl.DateTimeFormat("en-PH", {
  timeZone: PHILIPPINE_TIMEZONE,
  year: "numeric",
  month: "short",
  day: "numeric",
});

const manilaDateTimeDisplayFormatter = new Intl.DateTimeFormat("en-PH", {
  timeZone: PHILIPPINE_TIMEZONE,
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

/** Return the Philippine (UTC+8) calendar date as YYYY-MM-DD. */
export function getManilaDateIso(now: Date = new Date()): string {
  return manilaDatePartsFormatter.format(now);
}

/** Add whole calendar days to a YYYY-MM-DD date string without local-timezone drift. */
export function addCalendarDays(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day + days));
  const y = utc.getUTCFullYear();
  const m = String(utc.getUTCMonth() + 1).padStart(2, "0");
  const d = String(utc.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export interface DueDateBounds {
  min: string;
  max: string;
  defaultDue: string;
}

/** Allowed due_date bounds matching backend staff_borrowing.py (today..+30 PH days, default +7). */
export function getDueDateBounds(now: Date = new Date()): DueDateBounds {
  const today = getManilaDateIso(now);
  return {
    min: today,
    max: addCalendarDays(today, MAX_DUE_DAYS),
    defaultDue: addCalendarDays(today, DEFAULT_BORROW_DAYS),
  };
}

/** Format an ISO timestamp in Philippine time, e.g. "Dec 12, 2026". */
export function formatManilaDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "—";
  return manilaDateDisplayFormatter.format(parsed);
}

/** Format an ISO timestamp with time in Philippine time, e.g. "Dec 12, 2026, 11:59 PM". */
export function formatManilaDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "—";
  return manilaDateTimeDisplayFormatter.format(parsed);
}

/** Format a plain YYYY-MM-DD calendar date into readable Philippine label. */
export function formatPlainCalendarDate(isoDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  return formatManilaDate(`${isoDate}T12:00:00+08:00`);
}
