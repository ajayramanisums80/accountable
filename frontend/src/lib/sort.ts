// Sorting for the tables. Empty values, such as no last activity, go last
// whichever way the column is sorted.

export type Sortable = string | number | boolean | null | undefined;

export function isEmpty(value: Sortable): boolean {
  return value === null || value === undefined || value === "";
}

const collator = new Intl.Collator("en-US", { numeric: true, sensitivity: "base" });

// Ascending order of two values that aren't empty. ISO dates sort as text.
export function compareValues(a: Sortable, b: Sortable): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "boolean" && typeof b === "boolean") return Number(a) - Number(b);
  return collator.compare(String(a), String(b));
}

export function sortRows<T>(rows: T[], value: (row: T) => Sortable, desc = false): T[] {
  return [...rows].sort((rowA, rowB) => {
    const a = value(rowA);
    const b = value(rowB);
    if (isEmpty(a) && isEmpty(b)) return 0;
    if (isEmpty(a)) return 1;
    if (isEmpty(b)) return -1;
    const order = compareValues(a, b);
    return desc ? -order : order;
  });
}
