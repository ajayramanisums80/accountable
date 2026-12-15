// Dates, times, money and percentages in the formats of spec 1.5, using the
// browser's built-in Intl formatters set to en-US.

const moneyFormat = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
const shortDateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const longDateFormat = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "short",
  day: "numeric",
  year: "numeric",
});
const timeFormat = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
const weekdayFormat = new Intl.DateTimeFormat("en-US", { weekday: "long" });
const monthFormat = new Intl.DateTimeFormat("en-US", { month: "short" });
const monthYearFormat = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" });

export type DateInput = string | Date;

// "2026-12-14" is a local date. new Date("2026-12-14") would read it as UTC
// midnight, which is the day before in the Americas.
export function toDate(value: DateInput): Date {
  if (value instanceof Date) return value;
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (dateOnly) return new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));
  return new Date(value);
}

export function money(value: number): string {
  return moneyFormat.format(Math.round(value));
}

function trim(value: number, digits: number): string {
  return value.toFixed(digits).replace(/\.?0+$/, "");
}

// Chart axes only: $12.5k, $1.03M.
export function shortMoney(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `$${trim(value / 1_000_000, 2)}M`;
  if (abs >= 1_000) return `$${trim(value / 1_000, 1)}k`;
  return `$${Math.round(value)}`;
}

export function date(value: DateInput): string {
  return dateFormat.format(toDate(value));
}

export function shortDate(value: DateInput): string {
  return shortDateFormat.format(toDate(value));
}

export function longDate(value: DateInput): string {
  return longDateFormat.format(toDate(value));
}

export function time(value: DateInput): string {
  return timeFormat.format(toDate(value));
}

function startOfDay(value: Date): number {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
}

export function daysAgo(value: DateInput, now: Date = new Date()): number {
  return Math.round((startOfDay(now) - startOfDay(toDate(value))) / 86_400_000);
}

// "Today", "Yesterday" or the weekday within the last week, then the full date.
export function relativeDay(value: DateInput, now: Date = new Date()): string {
  const days = daysAgo(value, now);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days > 1 && days < 7) return weekdayFormat.format(toDate(value));
  return date(value);
}

export function relativeDateTime(value: DateInput, now: Date = new Date()): string {
  return `${relativeDay(value, now)}, ${time(value)}`;
}

export function percent(value: number): string {
  return `${Math.round(value)}%`;
}

export function monthLabel(month: string): string {
  return monthFormat.format(toDate(`${month}-01`));
}

export function monthYear(month: string): string {
  return monthYearFormat.format(toDate(`${month}-01`));
}

// "Jan to Dec 2026" within one year, "Feb 2026 to Jan 2027" across two.
export function monthRange(first: string, last: string): string {
  if (first.slice(0, 4) === last.slice(0, 4)) return `${monthLabel(first)} to ${monthYear(last)}`;
  return `${monthYear(first)} to ${monthYear(last)}`;
}

// The round number a chart axis should end on: the next 1, 2, 2.5, 5 or 10
// times a power of ten at or above the value.
export function niceCeiling(value: number): number {
  if (value <= 0) return 1;
  const power = Math.pow(10, Math.floor(Math.log10(value)));
  const n = value / power;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * power;
}

// Today's date as YYYY-MM-DD, in local time.
export function isoDate(value: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
}

// A local date and time for a datetime-local input: YYYY-MM-DDTHH:MM.
export function isoDateTimeLocal(value: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${isoDate(value)}T${pad(value.getHours())}:${pad(value.getMinutes())}`;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0]!.toUpperCase())
    .slice(0, 2)
    .join("");
}

export function firstName(name: string): string {
  return name.split(/\s+/)[0] ?? name;
}
