"""The dashboard's figures, read-only, worked out from the tables."""

from collections.abc import Sequence
from datetime import date

import sqlalchemy as sa
from fastapi import APIRouter
from sqlalchemy.engine import Connection

from backend import activities, clock, db

FUNNEL_STAGES = [*db.OPEN_STAGES, "won"]


def _dollars(value_times_percent: int) -> int:
    return (value_times_percent + 50) // 100


def _percent(part: int, whole: int) -> int | None:
    return None if whole == 0 else (part * 200 + whole) // (whole * 2)


def month_keys(today: date) -> list[str]:
    """This month and the 11 before it, oldest first, as YYYY-MM."""
    keys = []
    year, month = today.year, today.month
    for _ in range(12):
        keys.append(f"{year:04d}-{month:02d}")
        month -= 1
        if month == 0:
            year, month = year - 1, 12
    return list(reversed(keys))


def _lost_from(conn: Connection) -> dict[int, str]:
    """For each deal, the stage of its latest move to Lost."""
    a = db.activities
    query = (
        sa.select(a.c.deal_id, a.c.from_stage)
        .where(a.c.kind == "stage_change", a.c.to_stage == "lost", a.c.deal_id.is_not(None))
        .order_by(a.c.occurred_at, a.c.id)
    )
    return {deal_id: from_stage for deal_id, from_stage in conn.execute(query)}


def funnel(conn: Connection, deals: Sequence[sa.Row]) -> list[dict]:
    """Cumulative: an open deal counts at its stage and every stage before it,
    a won deal at every stage, and a lost deal up to the stage it was lost from
    (New when there's no move to Lost). A deal lost from Won counts up to
    Negotiation, since a lost deal is never counted as won."""
    lost_from = _lost_from(conn)
    order = {key: i for i, key in enumerate(FUNNEL_STAGES)}
    last_open = order[db.OPEN_STAGES[-1]]
    reached = [{"count": 0, "value": 0} for _ in FUNNEL_STAGES]
    for deal in deals:
        if deal.stage == "lost":
            last = min(order.get(lost_from.get(deal.id, "new"), 0), last_open)
        else:
            last = order[deal.stage]
        for i in range(last + 1):
            reached[i]["count"] += 1
            reached[i]["value"] += deal.value
    result = []
    for i, key in enumerate(FUNNEL_STAGES):
        # The share of the value that reached the stage before, as the funnel shows value.
        share = None if i == 0 else _percent(reached[i]["value"], reached[i - 1]["value"])
        result.append({"stage": key, "name": db.STAGE_NAMES[key], **reached[i], "share": share})
    return result


def summary(conn: Connection) -> dict:
    today = clock.today()
    d = db.deals
    deals = conn.execute(sa.select(d.c.id, d.c.stage, d.c.value, d.c.probability, d.c.close_date)).all()
    open_deals = [x for x in deals if x.stage in db.OPEN_STAGES]

    months = month_keys(today)
    revenue = dict.fromkeys(months, 0)
    won_count = dict.fromkeys(months, 0)
    lost_count = dict.fromkeys(months, 0)
    for deal in deals:
        key = deal.close_date.strftime("%Y-%m")
        if key not in revenue:
            continue
        if deal.stage == "won":
            revenue[key] += deal.value
            won_count[key] += 1
        elif deal.stage == "lost":
            lost_count[key] += 1
    won_total, lost_total = sum(won_count.values()), sum(lost_count.values())

    band = []
    for stage in db.OPEN_STAGES:
        in_stage = [x for x in open_deals if x.stage == stage]
        band.append(
            {
                "stage": stage,
                "name": db.STAGE_NAMES[stage],
                "count": len(in_stage),
                "value": sum(x.value for x in in_stage),
            }
        )

    follow_ups = activities.follow_ups(conn, today)
    return {
        "today": today,
        "open_pipeline": {"value": sum(x.value for x in open_deals), "count": len(open_deals)},
        "expected_revenue": _dollars(sum(x.value * x.probability for x in open_deals)),
        "won_this_month": revenue[months[-1]],
        "won_last_month": revenue[months[-2]],
        "overdue_count": len(follow_ups["overdue"]),
        "revenue_by_month": [{"month": m, "value": revenue[m]} for m in months],
        "revenue_12_months": sum(revenue.values()),
        "won_lost_by_month": [{"month": m, "won": won_count[m], "lost": lost_count[m]} for m in months],
        "won_count": won_total,
        "lost_count": lost_total,
        "win_rate": _percent(won_total, won_total + lost_total),
        "band": band,
        "funnel": funnel(conn, deals),
        "follow_ups": follow_ups,
        "recent": activities.recent(conn, 10),
    }


router = APIRouter(prefix="/api", tags=["dashboard"])


@router.get("/dashboard")
def dashboard_route() -> dict:
    with db.transaction() as conn:
        return summary(conn)
