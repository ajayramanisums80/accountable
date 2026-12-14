// The largest deal value, a trillion dollars, the same limit as the backend's
// deals.MAX_VALUE.
export const MAX_DEAL_VALUE = 1_000_000_000_000;

function clean(text: string): string {
  return text.trim().replace(/^\$\s*/, "");
}

// Whether the text is written as whole dollars, such as 12500, 12,500 or
// $12,500, however large. parseMoney also refuses numbers too large to hold
// exactly, so this tells "not a number" apart from "too large".
export function isMoneyText(text: string): boolean {
  return /^\d{1,3}(,\d{3})*$|^\d+$/.test(clean(text));
}

// Reads a typed value such as 12500, 12,500 or $12,500 into whole dollars.
// Returns null for anything else: fractions, negatives, text, and numbers
// too large to hold exactly.
export function parseMoney(text: string): number | null {
  if (!isMoneyText(text)) return null;
  const value = Number(clean(text).replaceAll(",", ""));
  return Number.isSafeInteger(value) ? value : null;
}

// Shows whole dollars with commas in the value field, without the $.
export function formatMoneyInput(value: number | null | undefined): string {
  if (value === null || value === undefined) return "";
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(value);
}
