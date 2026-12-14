// Reads a typed value such as 12500, 12,500 or $12,500 into whole dollars.
// Returns null for anything else: fractions, negatives and text.
export function parseMoney(text: string): number | null {
  const cleaned = text.trim().replace(/^\$\s*/, "");
  if (!/^\d{1,3}(,\d{3})*$|^\d+$/.test(cleaned)) return null;
  const value = Number(cleaned.replaceAll(",", ""));
  return Number.isSafeInteger(value) ? value : null;
}

// Shows whole dollars with commas in the value field, without the $.
export function formatMoneyInput(value: number | null | undefined): string {
  if (value === null || value === undefined) return "";
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(value);
}
