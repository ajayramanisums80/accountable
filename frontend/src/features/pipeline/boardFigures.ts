// The board's figures worked out from the cards in memory, so a drop shows
// straight away, before the server answers. The server's answer then replaces it.
import { isClosed, isOpen, stage as stageInfo, usualProbability, type StageKey } from "../../lib/stages";
import type { Deal } from "../deals/api";

export type BoardColumn = {
  stage: StageKey;
  name: string;
  open: boolean;
  count: number;
  value: number;
  expected: number | null;
  cards: Deal[];
};

export type Board = {
  columns: BoardColumn[];
  totals: { count: number; value: number; expected: number };
};

function dollars(valueTimesPercent: number): number {
  return Math.round(valueTimesPercent / 100);
}

function figures(stage: StageKey, cards: Deal[]): BoardColumn {
  const open = isOpen(stage);
  return {
    stage,
    name: stageInfo(stage).name,
    open,
    count: cards.length,
    value: cards.reduce((sum, d) => sum + d.value, 0),
    expected: open ? dollars(cards.reduce((sum, d) => sum + d.value * d.probability, 0)) : null,
    cards,
  };
}

export function withFigures(columns: { stage: StageKey; cards: Deal[] }[]): Board {
  const full = columns.map((c) => figures(c.stage, c.cards));
  const openCards = full.filter((c) => c.open).flatMap((c) => c.cards);
  return {
    columns: full,
    totals: {
      count: openCards.length,
      value: openCards.reduce((sum, d) => sum + d.value, 0),
      expected: dollars(openCards.reduce((sum, d) => sum + d.value * d.probability, 0)),
    },
  };
}

// Move a card to `index` in the column for `to`, applying what the stage rules
// would show: the usual probability, and for Won or Lost today's close date.
export function moveCard(board: Board, dealId: number, to: StageKey, index: number, today: string): Board {
  const from = board.columns.find((c) => c.cards.some((d) => d.id === dealId));
  if (!from) return board;
  const card = from.cards.find((d) => d.id === dealId)!;
  const changed = from.stage !== to;
  let moved = card;
  if (changed) {
    const closeDate = isClosed(to) ? today : card.close_date;
    const late = isOpen(to) && closeDate < today;
    moved = {
      ...card,
      stage: to,
      probability: usualProbability(to),
      close_date: closeDate,
      expected: isOpen(to) ? dollars(card.value * usualProbability(to)) : 0,
      late,
      late_days: late ? card.late_days : 0,
    };
  }

  const columns = board.columns.map((column) => {
    let cards = column.cards.filter((d) => d.id !== dealId);
    if (column.stage === to) {
      const at = Math.max(0, Math.min(index, cards.length));
      cards = [...cards.slice(0, at), moved, ...cards.slice(at)];
    }
    return { stage: column.stage, cards };
  });
  return withFigures(columns);
}
