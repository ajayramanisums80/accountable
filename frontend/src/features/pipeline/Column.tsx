import { useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import { money } from "../../lib/format";
import { stage as stageInfo } from "../../lib/stages";
import type { Deal } from "../deals/api";
import type { BoardColumn } from "./boardFigures";
import { DealCard } from "./DealCard";

// Won and Lost keep every closed deal, so they show a few and say how many more.
export const CLOSED_SHOWN = 4;

type Props = {
  column: BoardColumn;
  cards: Deal[];
  onAdd: () => void;
};

export function Column({ column, cards, onAdd }: Props) {
  const s = stageInfo(column.stage);
  const { setNodeRef, isOver } = useDroppable({ id: `column-${column.stage}` });
  const [expanded, setExpanded] = useState(false);
  const shown = column.open || expanded ? cards : cards.slice(0, CLOSED_SHOWN);
  const more = cards.length - shown.length;

  return (
    <section
      className={["column", column.open ? "" : "column-closed", isOver ? "column-over" : ""].join(" ")}
      data-testid={`column-${column.stage}`}
      aria-label={column.name}
    >
      <header className="column-head" style={{ background: s.fill, color: s.textOn }}>
        <div className="column-row">
          <h2>{column.name}</h2>
          <span className="column-count mono" data-testid="column-count">
            {column.count}
          </span>
        </div>
        <div className="column-row column-figures">
          <span className="mono" data-testid="column-value">
            {money(column.value)}
          </span>
          {column.expected !== null && (
            <span className="mono" data-testid="column-expected">
              exp {money(column.expected)}
            </span>
          )}
        </div>
      </header>
      <div ref={setNodeRef} className={expanded ? "column-body column-body-scroll" : "column-body"}>
        <SortableContext items={shown.map((d) => d.id)} strategy={verticalListSortingStrategy}>
          {shown.map((deal) => (
            <DealCard key={deal.id} deal={deal} />
          ))}
        </SortableContext>
        {shown.length === 0 && <div className="column-empty">No deals</div>}
        {more > 0 && (
          <button type="button" className="column-more" onClick={() => setExpanded(true)} data-testid="column-more">
            {more} more
          </button>
        )}
        <button type="button" className="column-add" onClick={onAdd}>
          <Plus size={15} aria-hidden />
          Add deal
        </button>
      </div>
    </section>
  );
}
