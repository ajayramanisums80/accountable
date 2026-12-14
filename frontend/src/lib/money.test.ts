import { describe, expect, it } from "vitest";
import { formatMoneyInput, parseMoney } from "./money";

describe("parseMoney", () => {
  it.each(["12500", "12,500", "$12,500", " $12500 ", "$ 12,500"])("reads %s as 12500", (text) => {
    expect(parseMoney(text)).toBe(12500);
  });

  it("reads zero", () => {
    expect(parseMoney("0")).toBe(0);
  });

  it.each(["12.50", "-500", "$-500", "abc", "", "12,50", "1,2345", "12 500"])("refuses %s", (text) => {
    expect(parseMoney(text)).toBeNull();
  });

  it("shows a value with commas for the input", () => {
    expect(formatMoneyInput(1234567)).toBe("1,234,567");
    expect(formatMoneyInput(null)).toBe("");
  });
});
