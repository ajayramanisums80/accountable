import { Link } from "react-router";
import { money } from "../../lib/format";
import { stage as stageInfo } from "../../lib/stages";
import type { StageFigure } from "./api";

// Today's open value by stage: one band, each part sized by its value, with
// the stage's name, count and value under it rather than on the colour.
export function PipelineBand({ band }: { band: StageFigure[] }) {
  const parts = band.filter((b) => b.value > 0);
  return (
    <section className="panel" aria-label="Open pipeline by stage">
      <div className="panel-head">
        <h2>Open pipeline by stage</h2>
        <Link to="/pipeline">Open the board</Link>
      </div>
      {parts.length === 0 ? (
        <div className="chart-empty">No open deals</div>
      ) : (
        <Link to="/pipeline" className="band-link" data-testid="pipeline-band" aria-label="Open the board">
          <div className="band">
            {parts.map((b) => (
              <div
                key={b.stage}
                style={{ flex: b.value, background: stageInfo(b.stage).color }}
                title={`${b.name}: ${money(b.value)}`}
              />
            ))}
          </div>
          <div className="band-labels">
            {parts.map((b) => (
              <div key={b.stage} style={{ flex: b.value }} data-testid={`band-${b.stage}`}>
                <div className="band-stage">
                  <i className="dot" style={{ background: stageInfo(b.stage).color }} aria-hidden />
                  {b.name} · {b.count} {b.count === 1 ? "deal" : "deals"}
                </div>
                <div className="band-value mono">{money(b.value)}</div>
              </div>
            ))}
          </div>
        </Link>
      )}
    </section>
  );
}
