import { describe, expect, it } from "vitest";
import {
  date,
  initials,
  isoDate,
  isoDateTimeLocal,
  longDate,
  money,
  monthLabel,
  percent,
  relativeDateTime,
  relativeDay,
  shortMoney,
  time,
  toDate,
} from "./format";

describe("format", () => {
  it("formats dates as Dec 14, 2026, reading date-only values as local dates", () => {
    expect(date("2026-12-14")).toBe("Dec 14, 2026");
    expect(date("2027-01-05")).toBe("Jan 5, 2027");
    expect(toDate("2026-12-14").getDate()).toBe(14);
    expect(longDate("2026-12-14")).toBe("Monday, Dec 14, 2026");
  });

  it("formats times as 3:45 PM", () => {
    expect(time("2026-12-14T15:45:00")).toBe("3:45 PM");
    expect(time("2026-12-14T09:05:00")).toBe("9:05 AM");
  });

  it("formats money with the dollar sign, rounded to the dollar", () => {
    expect(money(12500)).toBe("$12,500");
    expect(money(0)).toBe("$0");
    expect(money(1234.6)).toBe("$1,235");
  });

  it("shortens money on chart axes", () => {
    expect(shortMoney(12500)).toBe("$12.5k");
    expect(shortMoney(25000)).toBe("$25k");
    expect(shortMoney(1027450)).toBe("$1.03M");
    expect(shortMoney(800)).toBe("$800");
    expect(shortMoney(0)).toBe("$0");
  });

  it("reads days within the last week as Today, Yesterday or the weekday", () => {
    // The tests run on Monday, Dec 14, 2026.
    expect(relativeDay("2026-12-14T08:00:00")).toBe("Today");
    expect(relativeDay("2026-12-13T18:00:00")).toBe("Yesterday");
    expect(relativeDay("2026-12-11T09:00:00")).toBe("Friday");
    expect(relativeDay("2026-12-08T09:00:00")).toBe("Tuesday");
    expect(relativeDay("2026-12-07T09:00:00")).toBe("Dec 7, 2026");
    expect(relativeDay("2026-11-02T09:00:00")).toBe("Nov 2, 2026");
    expect(relativeDateTime("2026-12-14T10:42:00")).toBe("Today, 10:42 AM");
  });

  it("formats percentages as 25%", () => {
    expect(percent(25)).toBe("25%");
    expect(percent(66.6)).toBe("67%");
  });

  it("has helpers for months, inputs and initials", () => {
    expect(monthLabel("2026-01")).toBe("Jan");
    expect(isoDate()).toBe("2026-12-14");
    expect(isoDateTimeLocal()).toBe("2026-12-14T10:00");
    expect(initials("Jane van Doe")).toBe("JV");
  });
});
