import { useMemo, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { STAGE_KEYS, type StageKey } from "../../lib/stages";
import type { Deal } from "../deals/api";
import type { Board as BoardData } from "./boardFigures";
import { Column } from "./Column";
import { DealCardOverlay } from "./DealCard";

type Order = Record<StageKey, number[]>;

function orderOf(board: BoardData): Order {
  return Object.fromEntries(board.columns.map((c) => [c.stage, c.cards.map((d) => d.id)])) as Order;
}

type Props = {
  board: BoardData;
  onMove: (deal: Deal, stage: StageKey, index: number) => void;
  onAdd: (stage: StageKey) => void;
};

// The board's drag and drop, with dnd-kit. While a card is dragged, the
// columns' order is kept here; on drop, onMove saves it. The rest of the time
// the columns show the board's own order.
export function Board({ board, onMove, onAdd }: Props) {
  const sensors = useSensors(
    // A small distance, so a click still opens the deal.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      // Space picks up and drops; Enter is left to open the deal.
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space"] },
    }),
  );
  const boardOrder = useMemo(() => orderOf(board), [board]);
  // The order while a card is dragged, and null otherwise.
  const [dragOrder, setDragOrder] = useState<Order | null>(null);
  const order = dragOrder ?? boardOrder;
  const [active, setActive] = useState<Deal | null>(null);
  const origin = useRef<{ stage: StageKey; index: number } | null>(null);

  const deals = useMemo(() => new Map(board.columns.flatMap((c) => c.cards).map((d) => [d.id, d])), [board]);

  function containerOf(id: UniqueIdentifier): StageKey | null {
    const text = String(id);
    if (text.startsWith("column-")) return text.slice("column-".length) as StageKey;
    return STAGE_KEYS.find((stage) => order[stage].includes(Number(id))) ?? null;
  }

  function handleStart({ active: dragged }: DragStartEvent) {
    const deal = deals.get(Number(dragged.id)) ?? null;
    const stage = containerOf(dragged.id);
    setActive(deal);
    setDragOrder(boardOrder);
    origin.current = stage ? { stage, index: order[stage].indexOf(Number(dragged.id)) } : null;
  }

  function handleOver({ active: dragged, over }: DragOverEvent) {
    if (!over) return;
    const from = containerOf(dragged.id);
    const to = containerOf(over.id);
    if (!from || !to || from === to) return;
    setDragOrder((dragging) => {
      const current = dragging ?? boardOrder;
      const id = Number(dragged.id);
      const target = current[to].filter((x) => x !== id);
      const overIndex = target.indexOf(Number(over.id));
      const at = overIndex >= 0 ? overIndex : target.length;
      return {
        ...current,
        [from]: current[from].filter((x) => x !== id),
        [to]: [...target.slice(0, at), id, ...target.slice(at)],
      };
    });
  }

  function handleEnd({ active: dragged, over }: DragEndEvent) {
    const id = Number(dragged.id);
    const deal = deals.get(id);
    const start = origin.current;
    setActive(null);
    setDragOrder(null);
    origin.current = null;
    if (!over || !deal || !start) return;
    const stage = containerOf(over.id) ?? containerOf(dragged.id);
    if (!stage) return;
    let ids = order[stage];
    const from = ids.indexOf(id);
    const to = ids.indexOf(Number(over.id));
    if (from >= 0 && to >= 0 && from !== to) ids = arrayMove(ids, from, to);
    const index = ids.indexOf(id);
    if (stage === start.stage && index === start.index) return;
    onMove(deal, stage, index);
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleStart}
      onDragOver={handleOver}
      onDragEnd={handleEnd}
      onDragCancel={() => {
        setActive(null);
        setDragOrder(null);
        origin.current = null;
      }}
      accessibility={{
        announcements: {
          onDragStart: ({ active: a }) => `Picked up ${deals.get(Number(a.id))?.name ?? "deal"}.`,
          onDragOver: ({ over }) => (over ? `Over ${String(containerOf(over.id) ?? "")}.` : "Not over a column."),
          onDragEnd: ({ active: a, over }) =>
            over
              ? `Dropped ${deals.get(Number(a.id))?.name ?? "deal"} in ${String(containerOf(over.id) ?? "")}.`
              : "Dropped.",
          onDragCancel: () => "Move cancelled.",
        },
      }}
    >
      <div className="board" data-testid="board">
        {board.columns.map((column) => (
          <Column
            key={column.stage}
            column={column}
            cards={order[column.stage].map((id) => deals.get(id)).filter((d): d is Deal => Boolean(d))}
            onAdd={() => onAdd(column.stage)}
          />
        ))}
      </div>
      <DragOverlay>{active ? <DealCardOverlay deal={active} /> : null}</DragOverlay>
    </DndContext>
  );
}
