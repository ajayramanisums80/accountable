import datetime as dt

import sqlalchemy as sa
from fastapi import APIRouter

from backend.app.db.engine import get_engine
from backend.app.db.tables import activities, deals
from backend.app.routers import fetch_activity_outs, today_local_iso
from backend.app.schemas import (
    CLOSED_STAGES,
    FUNNEL_STAGES,
    DashboardKpis,
    DashboardMonthlyWon,
    DashboardOut,
    DashboardStageSummary,
)

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


def _trailing_12_months(today: dt.date) -> list[tuple[str, str]]:
    result: list[tuple[str, str]] = []
    anchor_index = today.year * 12 + (today.month - 1)
    for offset in range(-11, 1):
        y, m_idx = divmod(anchor_index + offset, 12)
        m = m_idx + 1
        key = f"{y:04d}-{m:02d}"
        label = dt.date(y, m, 1).strftime("%b")
        result.append((key, label))
    return result


@router.get("", response_model=DashboardOut)
def get_dashboard() -> DashboardOut:
    engine = get_engine()
    today = dt.date.today()
    today_iso = today_local_iso()

    with engine.connect() as conn:
        deal_rows = (
            conn.execute(
                sa.select(deals.c.stage, deals.c.value, deals.c.probability, deals.c.close_date)
            )
            .mappings()
            .all()
        )

        open_pipeline_value = 0
        open_deals_count = 0
        expected_revenue = 0

        funnel_counts: dict[str, int] = {stage: 0 for stage in FUNNEL_STAGES}
        funnel_values: dict[str, int] = {stage: 0 for stage in FUNNEL_STAGES}

        month_defs = _trailing_12_months(today)
        month_buckets: dict[str, dict[str, int]] = {
            key: {"revenue_won": 0, "deals_won": 0} for key, _ in month_defs
        }

        for row in deal_rows:
            stage = row["stage"]
            value = int(row["value"])
            prob = int(row["probability"])
            close_date = row["close_date"]

            if stage not in CLOSED_STAGES:
                open_deals_count += 1
                open_pipeline_value += value
                expected_revenue += round(value * prob / 100)

            if stage in funnel_counts:
                funnel_counts[stage] += 1
                funnel_values[stage] += value

            if stage == "Won":
                month_key = close_date[:7]
                if month_key in month_buckets:
                    month_buckets[month_key]["revenue_won"] += value
                    month_buckets[month_key]["deals_won"] += 1

        won_last_12_months_value = sum(b["revenue_won"] for b in month_buckets.values())
        won_last_12_months_count = sum(b["deals_won"] for b in month_buckets.values())

        stage_funnel = [
            DashboardStageSummary(
                stage=stage,
                count=funnel_counts[stage],
                value=funnel_values[stage],
            )
            for stage in FUNNEL_STAGES
        ]

        monthly_won = [
            DashboardMonthlyWon(
                month=key,
                label=label,
                revenue_won=month_buckets[key]["revenue_won"],
                deals_won=month_buckets[key]["deals_won"],
            )
            for key, label in month_defs
        ]

        open_follow_ups = fetch_activity_outs(
            conn,
            where_clause=sa.and_(
                activities.c.follow_up_date.is_not(None),
                activities.c.follow_up_done.is_(False),
            ),
        )
        open_follow_ups.sort(
            key=lambda a: (not a.is_follow_up_overdue, a.follow_up_date or "", a.id)
        )
        overdue_follow_ups_count = sum(1 for item in open_follow_ups if item.is_follow_up_overdue)

        recent_activity = fetch_activity_outs(conn, limit=25)

        return DashboardOut(
            today=today_iso,
            kpis=DashboardKpis(
                open_pipeline_value=open_pipeline_value,
                open_deals_count=open_deals_count,
                expected_revenue=expected_revenue,
                won_last_12_months_value=won_last_12_months_value,
                won_last_12_months_count=won_last_12_months_count,
                open_follow_ups_count=len(open_follow_ups),
                overdue_follow_ups_count=overdue_follow_ups_count,
            ),
            stage_funnel=stage_funnel,
            monthly_won=monthly_won,
            open_follow_ups=open_follow_ups,
            recent_activity=recent_activity,
        )
