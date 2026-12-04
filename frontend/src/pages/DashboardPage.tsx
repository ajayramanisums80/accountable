import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { api } from "../api";
import { Layout } from "../components/Layout";
import { ActivityKindBadge, EmptyState, FollowUpBadge } from "../components/ui";
import type { Activity, DashboardData } from "../types";
import { STAGE_META, formatCurrency, formatTimestamp } from "../utils";

function WonChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number; dataKey: string }>;
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const revenue = payload.find((p) => p.dataKey === "revenue_won")?.value ?? 0;
  const count = payload.find((p) => p.dataKey === "deals_won")?.value ?? 0;
  return (
    <div
      style={{
        background: "#FFFFFF",
        borderRadius: 12,
        padding: "10px 12px",
        boxShadow: "var(--shadow-lg)",
        fontSize: 12.5,
      }}
    >
      <div style={{ fontWeight: 700, marginBottom: 4 }}>{label}</div>
      <div className="mono" style={{ color: "var(--sea-text)" }}>
        Revenue won: {formatCurrency(revenue)}
      </div>
      <div className="mono" style={{ color: "var(--cerulean)" }}>
        Deals won: {count}
      </div>
    </div>
  );
}

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadSeqRef = useRef(0);

  const load = useCallback(async () => {
    const seq = ++loadSeqRef.current;
    try {
      const res = await api.dashboard();
      if (loadSeqRef.current !== seq) return;
      setData(res);
      setError(null);
      setLoading(false);
    } catch (err) {
      if (loadSeqRef.current !== seq) return;
      setError(
        err instanceof Error ? err.message : "Could not load dashboard.",
      );
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const seq = ++loadSeqRef.current;
    void api
      .dashboard()
      .then((res) => {
        if (!active || loadSeqRef.current !== seq) return;
        setData(res);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active || loadSeqRef.current !== seq) return;
        setError(
          err instanceof Error ? err.message : "Could not load dashboard.",
        );
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleMarkDone(activity: Activity) {
    try {
      await api.activities.update(activity.id, { follow_up_done: true });
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not complete follow-up.",
      );
    }
  }

  const funnelTotalValue =
    data?.stage_funnel.reduce((acc, item) => acc + item.value, 0) ?? 0;
  const maxFunnelValue =
    data?.stage_funnel.reduce((max, item) => Math.max(max, item.value), 0) ?? 0;

  const overdueFollowUps =
    data?.open_follow_ups.filter((f) => f.is_follow_up_overdue) ?? [];
  const upcomingFollowUps =
    data?.open_follow_ups.filter((f) => !f.is_follow_up_overdue) ?? [];

  return (
    <Layout
      headerAction={
        <Link to="/pipeline" className="btn btn-dark">
          View pipeline
        </Link>
      }
    >
      <div className="page-head">
        <div>
          <h1 className="page-title">Sales overview</h1>
          <p className="page-subtitle">
            Pipeline progress, closed revenue, and open follow-ups
          </p>
        </div>
      </div>

      {error ? <div className="error-banner">{error}</div> : null}

      {loading && !data ? (
        <div className="card">Loading dashboard...</div>
      ) : data ? (
        <>
          {/* Row 1: Symmetric 50/50 Bento Pair */}
          <div className="bento-pair">
            <section className="bento-card" aria-label="Sales stage funnel">
              <div className="hero-head">
                <div>
                  <div className="hero-kicker">Open sales pipeline</div>
                  <div className="hero-total mono">
                    {formatCurrency(data.kpis.open_pipeline_value)}
                  </div>
                </div>
                <div className="hero-expected">
                  <div className="hero-kicker">Stage funnel</div>
                  <div className="hero-expected-num mono">
                    {data.kpis.open_deals_count} open
                  </div>
                </div>
              </div>

              <div
                className="stage-stack"
                aria-label="Pipeline stage distribution"
              >
                {funnelTotalValue > 0 ? (
                  data.stage_funnel
                    .filter((item) => item.value > 0)
                    .map((item) => (
                      <div
                        key={item.stage}
                        className="stage-seg"
                        style={{
                          width: `${Math.max(4, (item.value / funnelTotalValue) * 100)}%`,
                          background: STAGE_META[item.stage].color,
                        }}
                        title={`${item.stage}: ${formatCurrency(item.value)}`}
                      />
                    ))
                ) : (
                  <div
                    className="stage-seg"
                    style={{ width: "100%", background: "var(--slate-soft)" }}
                  />
                )}
              </div>

              <div className="funnel-list">
                {data.stage_funnel.map((item) => {
                  const pct =
                    maxFunnelValue > 0
                      ? Math.round((item.value / maxFunnelValue) * 100)
                      : 0;
                  return (
                    <div key={item.stage} className="funnel-row">
                      <div className="funnel-label">
                        <span
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: 999,
                            background: STAGE_META[item.stage].color,
                            flexShrink: 0,
                          }}
                        />
                        <span>{item.stage}</span>
                      </div>
                      <div className="funnel-bar-track" aria-hidden="true">
                        <div
                          className="funnel-bar-fill"
                          style={{
                            width: `${item.value > 0 ? Math.max(4, pct) : 0}%`,
                            background: STAGE_META[item.stage].color,
                          }}
                        />
                      </div>
                      <div className="funnel-meta mono">
                        <span
                          style={{ color: "var(--ink-muted)", fontSize: 11.5 }}
                        >
                          {item.count}
                        </span>
                        <strong>{formatCurrency(item.value)}</strong>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="kpi-2x2" aria-label="Key metrics">
              <div className="mini-kpi">
                <div className="mk-label">Expected revenue</div>
                <div className="mk-val mono">
                  {formatCurrency(data.kpis.expected_revenue)}
                </div>
                <div className="mk-foot">Weighted across open deals</div>
              </div>

              <div className="mini-kpi">
                <div className="mk-label">Won (12 Mo)</div>
                <div className="mk-val mono">
                  {formatCurrency(data.kpis.won_last_12_months_value)}
                </div>
                <div className="mk-foot">
                  <span className="pill pill-sea mono">
                    {data.kpis.won_last_12_months_count} won
                  </span>
                </div>
              </div>

              <div className="mini-kpi">
                <div className="mk-label">Active deals</div>
                <div className="mk-val mono">{data.kpis.open_deals_count}</div>
                <div className="mk-foot">
                  <Link to="/deals" className="inline-link">
                    Open deals list
                  </Link>
                </div>
              </div>

              <div className="mini-kpi">
                <div className="mk-label">Open follow-ups</div>
                <div className="mk-val mono">
                  {data.kpis.open_follow_ups_count}
                </div>
                <div className="mk-foot">
                  {data.kpis.overdue_follow_ups_count > 0 ? (
                    <span className="pill pill-alert mono">
                      {data.kpis.overdue_follow_ups_count} overdue
                    </span>
                  ) : (
                    <span className="pill pill-sea">All on track</span>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* Row 2: Full-Width Combined 12-Month Chart */}
          <section
            className="bento-full"
            aria-label="Won revenue and deal count chart"
          >
            <div className="chart-head">
              <div>
                <h2 className="chart-title">Won revenue and deal count</h2>
                <p className="chart-sub">
                  Monthly closed won performance over the last 12 months
                </p>
              </div>
              <div className="legend">
                <span className="legend-item">
                  <span
                    className="swatch"
                    style={{ background: "var(--sea)" }}
                  />
                  Revenue won ($)
                </span>
                <span className="legend-item">
                  <span
                    className="swatch"
                    style={{ background: "var(--cerulean)" }}
                  />
                  Deals won (count)
                </span>
              </div>
            </div>

            {data.kpis.won_last_12_months_count === 0 ? (
              <EmptyState
                title="No won deals in the last 12 months"
                description="Move deals to Won in your Pipeline as deals close to track monthly revenue trends."
                action={
                  <Link to="/pipeline" className="btn btn-primary">
                    Open pipeline
                  </Link>
                }
              />
            ) : (
              <div style={{ width: "100%", height: 220 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={data.monthly_won}
                    margin={{ top: 10, right: 12, left: 6, bottom: 0 }}
                  >
                    <CartesianGrid stroke="#E6EDF0" vertical={false} />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{
                        fill: "#496A75",
                        fontSize: 11,
                        fontFamily: "JetBrains Mono",
                      }}
                    />
                    <YAxis
                      yAxisId="rev"
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(val: number) =>
                        val >= 1000 ? `$${Math.round(val / 1000)}k` : `$${val}`
                      }
                      tick={{
                        fill: "#6E8C96",
                        fontSize: 11,
                        fontFamily: "JetBrains Mono",
                      }}
                    />
                    <YAxis
                      yAxisId="cnt"
                      orientation="right"
                      allowDecimals={false}
                      axisLine={false}
                      tickLine={false}
                      tick={{
                        fill: "#118AB2",
                        fontSize: 11,
                        fontFamily: "JetBrains Mono",
                      }}
                    />
                    <Tooltip content={<WonChartTooltip />} />
                    <Bar
                      yAxisId="rev"
                      dataKey="revenue_won"
                      fill="#06D6A0"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={36}
                    />
                    <Line
                      yAxisId="cnt"
                      type="linear"
                      dataKey="deals_won"
                      stroke="#118AB2"
                      strokeWidth={2.75}
                      dot={{
                        r: 4.5,
                        fill: "#FFFFFF",
                        stroke: "#118AB2",
                        strokeWidth: 2.5,
                      }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* Row 3: Symmetric Equal-Height Scrollable Cards */}
          <div className="bento-pair">
            <section
              className="bento-card bento-scroll-card"
              aria-label="Open follow-ups"
            >
              <div className="card-top">
                <div>
                  <h2 className="chart-title">Follow-ups</h2>
                  <p className="chart-sub">Overdue and upcoming commitments</p>
                </div>
                {data.kpis.overdue_follow_ups_count > 0 ? (
                  <span className="pill pill-alert mono">
                    {data.kpis.overdue_follow_ups_count} overdue
                  </span>
                ) : null}
              </div>

              <div className="card-scroll-body">
                {data.open_follow_ups.length === 0 ? (
                  <EmptyState
                    title="No open follow-ups"
                    description="Schedule follow-up dates from any contact or deal timeline."
                    action={
                      <div className="row-actions">
                        <Link
                          to="/contacts"
                          className="btn btn-secondary btn-sm"
                        >
                          Contacts
                        </Link>
                        <Link to="/deals" className="btn btn-secondary btn-sm">
                          Deals
                        </Link>
                      </div>
                    }
                  />
                ) : (
                  <>
                    {overdueFollowUps.length > 0 ? (
                      <>
                        <div className="group-label">Overdue</div>
                        <div className="fu-list">
                          {overdueFollowUps.map((item) => (
                            <FollowUpItem
                              key={item.id}
                              activity={item}
                              onMarkDone={handleMarkDone}
                            />
                          ))}
                        </div>
                      </>
                    ) : null}

                    {upcomingFollowUps.length > 0 ? (
                      <>
                        <div className="group-label">Upcoming</div>
                        <div className="fu-list">
                          {upcomingFollowUps.map((item) => (
                            <FollowUpItem
                              key={item.id}
                              activity={item}
                              onMarkDone={handleMarkDone}
                            />
                          ))}
                        </div>
                      </>
                    ) : null}
                  </>
                )}
              </div>
            </section>

            <section
              className="bento-card bento-scroll-card"
              aria-label="Recent activity"
            >
              <div className="card-top">
                <div>
                  <h2 className="chart-title">Recent activity</h2>
                  <p className="chart-sub">
                    Calls, emails, notes, and stage moves
                  </p>
                </div>
                {data.recent_activity.length > 0 ? (
                  <span className="pill pill-sea mono">
                    {data.recent_activity.length} latest
                  </span>
                ) : null}
              </div>

              <div className="card-scroll-body">
                {data.recent_activity.length === 0 ? (
                  <EmptyState
                    title="No recent activity yet"
                    description="Log calls, emails, or notes on Contacts and Deals."
                    action={
                      <div className="row-actions">
                        <Link
                          to="/contacts"
                          className="btn btn-secondary btn-sm"
                        >
                          Contacts
                        </Link>
                        <Link to="/deals" className="btn btn-secondary btn-sm">
                          Deals
                        </Link>
                      </div>
                    }
                  />
                ) : (
                  <div className="act-list">
                    {data.recent_activity.map((item) => (
                      <div key={item.id} className="act-row">
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div className="act-title">{item.description}</div>
                          {item.deal_id ? (
                            <Link
                              to={`/deals/${item.deal_id}`}
                              className="act-link"
                            >
                              Deal: {item.deal_name}
                            </Link>
                          ) : item.contact_id ? (
                            <Link
                              to={`/contacts/${item.contact_id}`}
                              className="act-link"
                            >
                              Contact: {item.contact_name}
                            </Link>
                          ) : null}
                        </div>
                        <div className="act-meta-col">
                          <ActivityKindBadge kind={item.kind} />
                          <span
                            className="mono"
                            style={{
                              fontSize: 11,
                              color: "var(--ink-muted)",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {formatTimestamp(item.occurred_at)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>
        </>
      ) : null}
    </Layout>
  );
}

function FollowUpItem({
  activity,
  onMarkDone,
}: {
  activity: Activity;
  onMarkDone: (activity: Activity) => void;
}) {
  return (
    <div className={`fu-row${activity.is_follow_up_overdue ? " overdue" : ""}`}>
      <div className="fu-left">
        <button
          type="button"
          className="fu-check-btn"
          aria-label={`Mark follow-up done: ${activity.description}`}
          title="Mark done"
          onClick={() => onMarkDone(activity)}
        >
          <Check size={13} strokeWidth={2.75} />
        </button>
        <div style={{ minWidth: 0 }}>
          <div className="fu-title">{activity.description}</div>
          <div className="fu-meta">
            <span style={{ textTransform: "capitalize" }}>{activity.kind}</span>
            {activity.deal_id ? (
              <>
                {" · "}
                <Link to={`/deals/${activity.deal_id}`} className="inline-link">
                  {activity.deal_name}
                </Link>
              </>
            ) : activity.contact_id ? (
              <>
                {" · "}
                <Link
                  to={`/contacts/${activity.contact_id}`}
                  className="inline-link"
                >
                  {activity.contact_name}
                </Link>
              </>
            ) : null}
          </div>
        </div>
      </div>

      {activity.follow_up_date ? (
        <FollowUpBadge
          followUpDate={activity.follow_up_date}
          followUpDone={activity.follow_up_done}
          isOverdue={activity.is_follow_up_overdue}
        />
      ) : null}
    </div>
  );
}
