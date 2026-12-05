import type { ContactStatus, DealStage } from "./types";

export const STAGES: DealStage[] = [
  "New",
  "Qualified",
  "Proposal",
  "Negotiation",
  "Won",
  "Lost",
];

export const OPEN_STAGES: DealStage[] = [
  "New",
  "Qualified",
  "Proposal",
  "Negotiation",
];
export const FUNNEL_STAGES: DealStage[] = [
  "New",
  "Qualified",
  "Proposal",
  "Negotiation",
  "Won",
];
export const CLOSED_STAGES: ReadonlySet<DealStage> = new Set(["Won", "Lost"]);

export const STAGE_META: Record<
  DealStage,
  { defaultProbability: number; color: string; pillClass: string }
> = {
  New: { defaultProbability: 10, color: "var(--sea)", pillClass: "pill-sea" },
  Qualified: {
    defaultProbability: 25,
    color: "var(--marigold)",
    pillClass: "pill-marigold",
  },
  Proposal: {
    defaultProbability: 50,
    color: "var(--coral)",
    pillClass: "pill-coral",
  },
  Negotiation: {
    defaultProbability: 75,
    color: "var(--cerulean)",
    pillClass: "pill-cerulean",
  },
  Won: {
    defaultProbability: 100,
    color: "var(--stage-won)",
    pillClass: "pill-sea",
  },
  Lost: {
    defaultProbability: 0,
    color: "var(--raspberry)",
    pillClass: "pill-neutral",
  },
};

export const CONTACT_STATUS_META: Record<
  ContactStatus,
  { label: string; pillClass: string }
> = {
  lead: { label: "Lead", pillClass: "pill-marigold" },
  qualified: { label: "Qualified", pillClass: "pill-cerulean" },
  customer: { label: "Customer", pillClass: "pill-sea" },
};

export function formatCurrency(value: number): string {
  const rounded = Math.round(value);
  const absFormatted = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(Math.abs(rounded));
  return rounded < 0 ? `-$${absFormatted}` : `$${absFormatted}`;
}

export function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}

export function expectedRevenue(value: number, probability: number): number {
  return Math.round((value * probability) / 100);
}

export function todayLocalISO(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function nowLocalDatetimeInput(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${d}T${hh}:${mm}`;
}

export function parseLocalDate(ymd: string): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function isDateOverdue(ymd: string, now: Date = new Date()): boolean {
  return ymd < todayLocalISO(now);
}

export function formatShortDate(ymd: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return ymd;
  const date = parseLocalDate(ymd);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

export function formatTimestamp(iso: string): string {
  const clean = iso.slice(0, 16).replace("T", " ");
  return clean;
}

export function isSafeHttpUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return url.startsWith("https://") || url.startsWith("http://");
}

export function isAbortError(err: unknown): boolean {
  return (
    (err instanceof DOMException || err instanceof Error) &&
    err.name === "AbortError"
  );
}

export function parsePositiveId(raw: string | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw)) return null;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}
