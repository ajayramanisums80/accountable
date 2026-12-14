import { describe, expect, it } from "vitest";
import { sortRows } from "./sort";

type Row = { name: string; last: string | null; value: number };

const rows: Row[] = [
  { name: "b", last: "2026-12-01T09:00:00", value: 30 },
  { name: "a", last: null, value: 10 },
  { name: "c", last: "2026-11-15T09:00:00", value: 200 },
  { name: "d", last: "2026-12-10T14:30:00", value: 4 },
  { name: "e", last: null, value: 0 },
];

describe("sortRows", () => {
  it("puts empty last activity values last ascending", () => {
    expect(sortRows(rows, (r) => r.last).map((r) => r.name)).toEqual(["c", "b", "d", "a", "e"]);
  });

  it("puts empty last activity values last descending too", () => {
    expect(sortRows(rows, (r) => r.last, true).map((r) => r.name)).toEqual(["d", "b", "c", "a", "e"]);
  });

  it("sorts numbers as numbers and text ignoring case", () => {
    expect(sortRows(rows, (r) => r.value).map((r) => r.value)).toEqual([0, 4, 10, 30, 200]);
    const names = [{ n: "beta" }, { n: "Alpha" }, { n: "item 10" }, { n: "item 9" }];
    expect(sortRows(names, (r) => r.n).map((r) => r.n)).toEqual(["Alpha", "beta", "item 9", "item 10"]);
  });

  it("sorts dates correctly", () => {
    const dates = [{ d: "2027-01-05" }, { d: "2026-12-31" }, { d: "2026-02-01" }];
    expect(sortRows(dates, (r) => r.d).map((r) => r.d)).toEqual(["2026-02-01", "2026-12-31", "2027-01-05"]);
  });
});
