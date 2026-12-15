import { describe, expect, it } from "vitest";
import { STAGE_KEYS, type StageKey } from "../../lib/stages";
import type { Deal } from "../deals/api";
import { moveCard, withFigures } from "./boardFigures";

const TODAY = "2026-12-14";

function deal(id: number, stage: StageKey, value: number, probability: number, close = "2027-01-10"): Deal {
  return {
    id,
    name: `Deal ${id}`,
    organization_id: 1,
    organization_name: "Acme",
    main_contact_id: 1,
    main_contact_name: "Jane",
    stage,
    value,
    probability,
    expected: Math.round((value * probability) / 100),
    close_date: close,
    position: 0,
    late: false,
    late_days: 0,
    needs_organization: false,
    needs_contact: false,
    created_at: "",
    updated_at: "",
  };
}

function board() {
  const cards: Record<StageKey, Deal[]> = {
    new: [deal(1, "new", 1000, 10), deal(2, "new", 2000, 10)],
    qualified: [deal(3, "qualified", 4000, 25)],
    proposal: [],
    negotiation: [deal(4, "negotiation", 10000, 75)],
    won: [deal(5, "won", 9000, 100, "2026-11-01")],
    lost: [],
  };
  return withFigures(STAGE_KEYS.map((stage) => ({ stage, cards: cards[stage] })));
}

function col(b: ReturnType<typeof board>, stage: StageKey) {
  return b.columns.find((c) => c.stage === stage)!;
}

describe("board figures", () => {
  it("works out each column and the open totals", () => {
    const b = board();
    expect(col(b, "new")).toMatchObject({ count: 2, value: 3000, expected: 300 });
    expect(col(b, "won")).toMatchObject({ count: 1, value: 9000, expected: null });
    expect(b.totals).toEqual({ count: 4, value: 17000, expected: 300 + 1000 + 7500 });
  });

  it("moving a card updates both columns' count, value and expected revenue, and the open totals", () => {
    const b = moveCard(board(), 2, "proposal", 0, TODAY);
    expect(col(b, "new")).toMatchObject({ count: 1, value: 1000, expected: 100 });
    expect(col(b, "proposal")).toMatchObject({ count: 1, value: 2000, expected: 1000 });
    expect(col(b, "proposal").cards[0]).toMatchObject({ stage: "proposal", probability: 50, expected: 1000 });
    expect(b.totals).toEqual({ count: 4, value: 17000, expected: 100 + 1000 + 1000 + 7500 });
  });

  it("moving into Won or Lost takes it out of the open totals and dates it today", () => {
    const won = moveCard(board(), 4, "won", 0, TODAY);
    expect(won.totals).toEqual({ count: 3, value: 7000, expected: 1300 });
    expect(col(won, "won")).toMatchObject({ count: 2, value: 19000 });
    expect(col(won, "won").cards[0]).toMatchObject({ id: 4, probability: 100, close_date: TODAY });
    const lost = moveCard(board(), 3, "lost", 0, TODAY);
    expect(lost.totals.count).toBe(3);
    expect(col(lost, "lost").cards[0]).toMatchObject({ probability: 0, close_date: TODAY });
  });

  it("reordering within a column keeps the totals", () => {
    const before = board();
    const after = moveCard(before, 1, "new", 1, TODAY);
    expect(col(after, "new").cards.map((d) => d.id)).toEqual([2, 1]);
    expect(after.totals).toEqual(before.totals);
    expect(col(after, "new").cards[1]!.probability).toBe(10);
  });

  it("reopening a won deal with a past close date shows it late", () => {
    const b = moveCard(board(), 5, "negotiation", 0, TODAY);
    expect(col(b, "negotiation").cards[0]).toMatchObject({ stage: "negotiation", late: true, probability: 75 });
  });
});
