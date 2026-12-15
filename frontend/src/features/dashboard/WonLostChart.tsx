import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { monthLabel, monthYear, percent } from "../../lib/format";
import { stage as stageInfo } from "../../lib/stages";
import type { Dashboard } from "./api";

const WON = stageInfo("won").color;
const LOST = stageInfo("lost").color;
const MUTED = "#56737D";

type Point = { month: string; won: number; lost: number };

function ChartTooltip({ active, payload }: { active?: boolean; payload?: { payload: Point }[] }) {
  if (!active || !payload?.length) return null;
  const point = payload[0]!.payload;
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-label">{monthYear(point.month)}</div>
      <div className="chart-tooltip-row">
        <i className="dot" style={{ background: WON }} aria-hidden /> Won <b className="mono">{point.won}</b>
      </div>
      <div className="chart-tooltip-row">
        <i className="dot" style={{ background: LOST }} aria-hidden /> Lost <b className="mono">{point.lost}</b>
      </div>
    </div>
  );
}

// Deals won and lost by month over the last 12 months, with the totals and win rate.
export function WonLostChart({ data }: { data: Dashboard }) {
  const empty = data.won_count + data.lost_count === 0;
  const top = Math.max(3, ...data.won_lost_by_month.map((m) => Math.max(m.won, m.lost)));
  return (
    <section className="panel" aria-label="Won and lost">
      <div className="panel-head">
        <h2>Won and lost</h2>
        <div className="chart-legend">
          <span>
            <i className="dot" style={{ background: WON }} aria-hidden />
            Won
          </span>
          <span>
            <i className="dot" style={{ background: LOST }} aria-hidden />
            Lost
          </span>
        </div>
      </div>
      {empty ? (
        <div className="chart-empty">No deals won or lost in the last 12 months</div>
      ) : (
        <div className="chart-box" role="img" aria-label="Deals won and lost by month">
          <ResponsiveContainer width="100%" height={310}>
            <BarChart data={data.won_lost_by_month} margin={{ top: 8, right: 4, bottom: 0, left: -24 }} barGap={2}>
              <CartesianGrid vertical={false} stroke="#E3EAEC" />
              <XAxis
                dataKey="month"
                tickFormatter={(m: string) => monthLabel(m).charAt(0)}
                tick={{ fill: MUTED, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                interval={0}
              />
              <YAxis
                allowDecimals={false}
                domain={[0, top]}
                tick={{ fill: MUTED, fontSize: 11, fontFamily: "JetBrains Mono" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: "#F0F4F5" }} />
              <Bar dataKey="won" name="Won" fill={WON} barSize={10} radius={[4, 4, 0, 0]} isAnimationActive={false} />
              <Bar
                dataKey="lost"
                name="Lost"
                fill={LOST}
                barSize={10}
                radius={[4, 4, 0, 0]}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
      <div className="winrate">
        <div>
          <div className="winrate-label">Won</div>
          <div className="winrate-value mono" data-testid="figure-won-count">
            {data.won_count}
          </div>
        </div>
        <div>
          <div className="winrate-label">Lost</div>
          <div className="winrate-value mono" data-testid="figure-lost-count">
            {data.lost_count}
          </div>
        </div>
        <div>
          <div className="winrate-label">Win rate</div>
          <div className="winrate-value mono" data-testid="figure-win-rate">
            {data.win_rate === null ? "None yet" : percent(data.win_rate)}
          </div>
        </div>
      </div>
    </section>
  );
}
