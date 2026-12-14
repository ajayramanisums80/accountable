import { describe, expect, it } from "vitest";
import shared from "../../../shared/stages.json";
import { OPEN_STAGE_KEYS, STAGES, STAGE_KEYS, isOpen, stage, usualProbability } from "./stages";

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

describe("stages", () => {
  it("lists the six stages in board order", () => {
    expect(STAGE_KEYS).toEqual(["new", "qualified", "proposal", "negotiation", "won", "lost"]);
    expect(OPEN_STAGE_KEYS).toEqual(["new", "qualified", "proposal", "negotiation"]);
    expect(isOpen("won")).toBe(false);
  });

  it("takes names and probabilities from shared/stages.json", () => {
    for (const s of shared) {
      expect(stage(s.key as never).name).toBe(s.name);
      expect(usualProbability(s.key as never)).toBe(s.probability);
    }
    expect(STAGES.map((s) => s.probability)).toEqual([10, 25, 50, 75, 100, 0]);
  });

  it("uses the stage colours from the spec", () => {
    expect(STAGES.map((s) => s.color)).toEqual(["#06D6A0", "#FFC145", "#F78C6B", "#118AB2", "#073B4C", "#9AABB1"]);
  });

  it("puts white text only on Midnight and the darker Cerulean, and Midnight on the rest", () => {
    const white = STAGES.filter((s) => s.textOn === "#FFFFFF").map((s) => s.fill);
    expect(white).toEqual(["#0C6E8F", "#073B4C"]);
    for (const s of STAGES.filter((x) => x.textOn !== "#FFFFFF")) expect(s.textOn).toBe("#073B4C");
  });

  it("keeps every text colour readable on its fill and on white", () => {
    for (const s of STAGES) {
      expect(contrast(s.textOn, s.fill)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(s.text, "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
      expect(contrast("#073B4C", s.tint)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
