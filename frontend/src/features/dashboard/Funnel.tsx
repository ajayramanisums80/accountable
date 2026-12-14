import { Link } from "react-router";
import { money, shortMoney } from "../../lib/format";
import { stage as stageInfo } from "../../lib/stages";
import type { Dashboard } from "./api";

// The cumulative funnel: the value that reached each stage, narrowing down
// the stages. Each stage opens the Deals table filtered to it.
export function Funnel({ funnel }: { funnel: Dashboard["funnel"] }) {
  const max = Math.max(...funnel.map((f) => f.value), 0);
  return (
    <section className="panel" aria-label="Sales funnel">
      <div className="panel-head">
        <h2>Sales funnel</h2>
        <span className="panel-aside">Value reaching each stage</span>
      </div>
      {max === 0 ? (
        <div className="chart-empty">No deals yet</div>
      ) : (
        <ol className="funnel">
          {funnel.map((f, i) => {
            const s = stageInfo(f.stage);
            const width = 30 + 70 * (f.value / max);
            // Small white text on Cerulean is hard to read, so Negotiation's value sits in a white pill.
            const pill = f.stage === "negotiation";
            return (
              <li key={f.stage}>
                <Link
                  to={`/deals?stage=${f.stage}`}
                  className="funnel-step"
                  data-testid={`funnel-${f.stage}`}
                  aria-label={`${f.name}: ${f.count} deals, ${money(f.value)}`}
                >
                  <div className="funnel-meta">
                    <span>
                      <b>{f.name}</b> · {f.count} {f.count === 1 ? "deal" : "deals"}
                    </span>
                    <span>{i === 0 ? "Every deal" : f.share === null ? "" : `${f.share}% of the stage before`}</span>
                  </div>
                  <div className="funnel-row">
                    <div
                      className="funnel-bar mono"
                      style={{ width: `${width}%`, background: s.color, color: pill ? "#073B4C" : s.textOn }}
                      title={money(f.value)}
                    >
                      {pill ? <span className="funnel-pill">{shortMoney(f.value)}</span> : shortMoney(f.value)}
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
