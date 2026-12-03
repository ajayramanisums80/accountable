import { describe, expect, it } from "vitest";

import {
  expectedRevenue,
  formatCurrency,
  formatPercent,
  isDateOverdue,
  todayLocalISO,
} from "../utils";

describe("utils", () => {
  it("formats whole US dollars without decimals", () => {
    expect(formatCurrency(0)).toBe("$0");
    expect(formatCurrency(500)).toBe("$500");
    expect(formatCurrency(12500)).toBe("$12,500");
    expect(formatCurrency(1250000)).toBe("$1,250,000");
    expect(formatCurrency(12499.6)).toBe("$12,500");
  });

  it("formats percentages and calculates expected revenue", () => {
    expect(formatPercent(75)).toBe("75%");
    expect(expectedRevenue(12500, 50)).toBe(6250);
    expect(expectedRevenue(1000, 33)).toBe(330);
  });

  it("evaluates overdue strictly in local calendar dates", () => {
    const anchor = new Date(2026, 11, 3, 23, 55, 0); // Dec 3, 2026 23:55 local
    expect(todayLocalISO(anchor)).toBe("2026-12-03");
    expect(isDateOverdue("2026-12-02", anchor)).toBe(true);
    expect(isDateOverdue("2026-12-03", anchor)).toBe(false);
    expect(isDateOverdue("2026-12-04", anchor)).toBe(false);
  });
});
