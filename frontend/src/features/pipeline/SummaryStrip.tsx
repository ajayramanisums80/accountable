import { money } from "../../lib/format";
import { stage as stageInfo } from "../../lib/stages";
import type { Board } from "./boardFigures";

// The open deals' value, expected revenue and count, with a thin bar of the
// open pipeline in the stage colours.
export function SummaryStrip({ board }: { board: Board }) {
  const open = board.columns.filter((c) => c.open && c.value > 0);
  return (
    <section className="summary" aria-label="Open pipeline">
      <div>
        <div className="summary-label">Open pipeline</div>
        <div className="summary-value mono" data-testid="board-value">
          {money(board.totals.value)}
        </div>
      </div>
      <div>
        <div className="summary-label">Expected revenue</div>
        <div className="summary-value mono" data-testid="board-expected">
          {money(board.totals.expected)}
        </div>
      </div>
      <div>
        <div className="summary-label">Open deals</div>
        <div className="summary-value mono" data-testid="board-count">
          {board.totals.count}
        </div>
      </div>
      <div className="thin-bar" aria-hidden>
        {open.map((c) => (
          <div key={c.stage} style={{ flex: c.value, background: stageInfo(c.stage).color }} title={c.name} />
        ))}
      </div>
    </section>
  );
}
