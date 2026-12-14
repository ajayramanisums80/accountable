import { Link } from "react-router";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { money, monthLabel, monthYear, shortMoney } from "../../lib/format";
import type { Dashboard } from "./api";

const SEA = "#06D6A0";
const MIST = "#CDD8DB";
const MIDNIGHT = "#073B4C";

type Point = { month: string; value: number };

function ChartTooltip({ active, payload }: { active?: boolean; payload?: { payload: Point }[] }) {
  if (!active || !payload?.length) return null;
  const point = payload[0]!.payload;
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-label">{monthYear(point.month)}</div>
      <div className="mono chart-tooltip-value">{money(point.value)}</div>
    </div>
  );
}

// The Midnight panel: the main figures on the left, revenue won by month on the right.
export function HeroPanel({ data }: { data: Dashboard }) {
  const months = data.revenue_by_month;
  const first = months[0]!.month;
  const last = months[months.length - 1]!.month;
  const previous = months[months.length - 2]!.month;
  const allZero = months.every((m) => m.value === 0);

  return (
    <section className="hero" aria-label="Key figures">
      <div className="hero-figures">
        <Link to="/pipeline" className="hero-figure hero-link" data-testid="hero-open-pipeline">
          <div className="hero-label">Open pipeline</div>
          <div className="hero-big mono" data-testid="figure-open-pipeline">
            {money(data.open_pipeline.value)}
          </div>
          <div className="hero-note" data-testid="figure-open-count">
            {data.open_pipeline.count} open {data.open_pipeline.count === 1 ? "deal" : "deals"}
          </div>
        </Link>
        <div className="hero-figure">
          <div className="hero-label">Expected revenue</div>
          <div className="hero-mid mono" data-testid="figure-expected">
            {money(data.expected_revenue)}
          </div>
          <div className="hero-note">Value times probability of close</div>
        </div>
        <div className="hero-pair">
          <div className="hero-figure">
            <div className="hero-label">Won this month</div>
            <div className="hero-mid mono" data-testid="figure-won-month">
              {money(data.won_this_month)}
            </div>
            <div className="hero-note">
              {monthLabel(previous)} <span className="mono">{money(data.won_last_month)}</span>
            </div>
          </div>
          <div className="hero-figure">
            <div className="hero-label">Overdue</div>
            <div
              className={data.overdue_count > 0 ? "hero-mid mono hero-alert" : "hero-mid mono"}
              data-testid="figure-overdue"
            >
              {data.overdue_count}
            </div>
            <div className="hero-note">follow-ups</div>
          </div>
        </div>
      </div>

      <div className="hero-chart">
        <div className="hero-chart-title">
          <span>
            Revenue won by month, {monthYear(first)} to {monthYear(last)}
          </span>
          <span>
            Last 12 months{" "}
            <b className="mono" data-testid="figure-revenue-12">
              {money(data.revenue_12_months)}
            </b>
          </span>
        </div>
        {allZero ? (
          <div className="chart-empty chart-empty-dark">No deals won in the last 12 months</div>
        ) : (
          <div className="chart-box" data-testid="revenue-chart" role="img" aria-label="Revenue won by month">
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={months} margin={{ top: 12, right: 12, bottom: 0, left: 4 }}>
                <CartesianGrid vertical={false} stroke={MIST} strokeOpacity={0.15} />
                <XAxis
                  dataKey="month"
                  tickFormatter={monthLabel}
                  tick={{ fill: MIST, fillOpacity: 0.75, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                />
                <YAxis
                  tickFormatter={shortMoney}
                  tick={{ fill: MIST, fillOpacity: 0.75, fontSize: 12, fontFamily: "JetBrains Mono" }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <Tooltip content={<ChartTooltip />} cursor={{ stroke: MIST, strokeOpacity: 0.5, strokeDasharray: "4 4" }} />
                <Area
                  type="linear"
                  dataKey="value"
                  stroke={SEA}
                  strokeWidth={3}
                  fill={SEA}
                  fillOpacity={0.12}
                  dot={{ r: 4, fill: SEA, stroke: MIDNIGHT, strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: SEA, stroke: MIDNIGHT, strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </section>
  );
}
