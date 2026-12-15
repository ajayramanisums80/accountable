from datetime import date, datetime

from backend import clock, dashboard, deals
from backend.activities import ActivityCreate, log

from .conftest import NOW


def deal_in(org, contact, **values) -> deals.DealIn:
    fields = {
        "name": "Deal",
        "organization_id": org,
        "main_contact_id": contact,
        "value": 1000,
        "close_date": "2027-01-15",
    }
    return deals.DealIn.model_validate({**fields, **values})


def won_on(conn, org, contact, day: date, value: int) -> int:
    """A deal won on a given day, by moving it to Won with the clock set back."""
    deal = deals.create(conn, deal_in(org, contact, value=value))
    clock.set_clock(datetime.combine(day, datetime.min.time()).replace(hour=12))
    deals.move(conn, deal["id"], "won", 0)
    clock.set_clock(NOW)
    return deal["id"]


def lost_on(conn, org, contact, day: date, value: int = 1000) -> int:
    deal = deals.create(conn, deal_in(org, contact, value=value))
    clock.set_clock(datetime.combine(day, datetime.min.time()).replace(hour=12))
    deals.move(conn, deal["id"], "lost", 0)
    clock.set_clock(NOW)
    return deal["id"]


def test_open_pipeline_and_expected_revenue_equal_the_sums_over_open_deals(conn, make):
    org = make.org()
    jane = make.contact(org)
    deals.create(conn, deal_in(org, jane, value=1000, stage="new"))
    deals.create(conn, deal_in(org, jane, value=3333, stage="negotiation"))
    deals.create(conn, deal_in(org, jane, value=9999, stage="won"))
    summary = dashboard.summary(conn)
    open_deals = deals.list_all(conn, state="open")
    assert summary["open_pipeline"] == {"value": sum(d["value"] for d in open_deals), "count": 2}
    assert summary["expected_revenue"] == deals.pipeline(conn)["totals"]["expected"] == 2600  # 100 + 2499.75


def test_month_keys_are_this_month_and_the_11_before():
    keys = dashboard.month_keys(date(2026, 12, 14))
    assert keys[0] == "2026-01" and keys[-1] == "2026-12" and len(keys) == 12
    assert dashboard.month_keys(date(2027, 2, 1))[0] == "2026-03"


def test_revenue_won_and_counts_cover_the_right_12_months(conn, make):
    org = make.org()
    jane = make.contact(org)
    won_on(conn, org, jane, date(2026, 12, 3), 5000)  # this month
    won_on(conn, org, jane, date(2026, 11, 20), 2000)  # last month
    won_on(conn, org, jane, date(2026, 1, 1), 700)  # 11 months ago, the first month
    won_on(conn, org, jane, date(2025, 12, 31), 9999)  # 12 months ago, left out
    lost_on(conn, org, jane, date(2026, 6, 10))
    lost_on(conn, org, jane, date(2025, 11, 1))  # left out
    summary = dashboard.summary(conn)
    by_month = {m["month"]: m["value"] for m in summary["revenue_by_month"]}
    assert by_month["2026-12"] == 5000
    assert by_month["2026-11"] == 2000
    assert by_month["2026-01"] == 700
    assert "2025-12" not in by_month
    assert summary["won_this_month"] == 5000
    assert summary["won_last_month"] == 2000
    assert summary["revenue_12_months"] == 7700
    assert (summary["won_count"], summary["lost_count"]) == (3, 1)
    counts = {m["month"]: (m["won"], m["lost"]) for m in summary["won_lost_by_month"]}
    assert counts["2026-06"] == (0, 1)


def test_the_win_rate(conn, make):
    org = make.org()
    jane = make.contact(org)
    assert dashboard.summary(conn)["win_rate"] is None
    for day in (date(2026, 10, 1), date(2026, 11, 1)):
        won_on(conn, org, jane, day, 1000)
    lost_on(conn, org, jane, date(2026, 9, 1))
    assert dashboard.summary(conn)["win_rate"] == 67


def test_the_cumulative_funnel_against_a_hand_worked_set(conn, make):
    org = make.org()
    jane = make.contact(org)
    # Open deals at each stage: values 1, 10, 100, 1000.
    for stage, value in (("new", 1), ("qualified", 10), ("proposal", 100), ("negotiation", 1000)):
        deals.create(conn, deal_in(org, jane, stage=stage, value=value))
    # A won deal: 10000.
    deals.create(conn, deal_in(org, jane, stage="won", value=10000))
    # Lost from Proposal: 100000.
    lost = deals.create(conn, deal_in(org, jane, stage="proposal", value=100000))
    deals.move(conn, lost["id"], "lost", 0)
    # Added straight into Lost, so lost from New: 1000000.
    deals.create(conn, deal_in(org, jane, stage="lost", value=1000000))
    # Lost from Negotiation, reopened to New, lost again from Qualified: 10000000.
    twice = deals.create(conn, deal_in(org, jane, stage="negotiation", value=10000000))
    deals.move(conn, twice["id"], "lost", 0)
    deals.move(conn, twice["id"], "qualified", 0)
    clock.set_clock(datetime(2026, 12, 14, 10, 5))
    deals.move(conn, twice["id"], "lost", 0)
    clock.set_clock(NOW)

    funnel = {f["stage"]: f for f in dashboard.summary(conn)["funnel"]}
    assert [f["stage"] for f in dashboard.summary(conn)["funnel"]] == [
        "new",
        "qualified",
        "proposal",
        "negotiation",
        "won",
    ]
    assert (funnel["new"]["count"], funnel["new"]["value"]) == (8, 11111111)
    assert (funnel["qualified"]["count"], funnel["qualified"]["value"]) == (6, 10111110)
    assert (funnel["proposal"]["count"], funnel["proposal"]["value"]) == (4, 111100)
    assert (funnel["negotiation"]["count"], funnel["negotiation"]["value"]) == (2, 11000)
    assert (funnel["won"]["count"], funnel["won"]["value"]) == (1, 10000)
    assert funnel["new"]["share"] is None
    # Shares are of value: 10111110 of 11111111, 111100 of 10111110, 11000 of 111100, 10000 of 11000.
    assert funnel["qualified"]["share"] == 91
    assert funnel["proposal"]["share"] == 1
    assert funnel["negotiation"]["share"] == 10
    assert funnel["won"]["share"] == 91


def test_a_deal_lost_from_won_counts_up_to_negotiation_not_as_won(conn, make):
    org = make.org()
    jane = make.contact(org)
    deals.create(conn, deal_in(org, jane, stage="won", value=10))
    lost = deals.create(conn, deal_in(org, jane, stage="won", value=1000))
    deals.move(conn, lost["id"], "lost", 0)

    summary = dashboard.summary(conn)
    funnel = {f["stage"]: f for f in summary["funnel"]}
    assert (funnel["won"]["count"], funnel["won"]["value"]) == (1, 10)
    assert funnel["won"]["count"] == summary["won_count"]
    assert (funnel["negotiation"]["count"], funnel["negotiation"]["value"]) == (2, 1010)
    assert (funnel["new"]["count"], funnel["new"]["value"]) == (2, 1010)


def test_the_open_pipeline_band(conn, make):
    org = make.org()
    jane = make.contact(org)
    deals.create(conn, deal_in(org, jane, stage="proposal", value=400))
    deals.create(conn, deal_in(org, jane, stage="proposal", value=600))
    band = {b["stage"]: b for b in dashboard.summary(conn)["band"]}
    assert list(band) == ["new", "qualified", "proposal", "negotiation"]
    assert (band["proposal"]["count"], band["proposal"]["value"]) == (2, 1000)
    assert band["new"]["count"] == 0


def test_follow_ups_overdue_and_next_7_days_only_with_boundaries(conn, make):
    org = make.org()
    jane = make.contact(org)

    def follow_up(day: str, done: bool = False, text: str = "") -> int:
        entry = log(
            conn,
            ActivityCreate(contact_id=jane, kind="call", description=text or day, follow_up_date=day, done=done),
        )
        return entry["id"]

    old = follow_up("2026-12-01")
    yesterday = follow_up("2026-12-13")
    today = follow_up("2026-12-14")
    in_7 = follow_up("2026-12-21")
    follow_up("2026-12-22")  # 8 days ahead, left out
    follow_up("2026-12-10", done=True)  # done, left out
    soon = follow_up("2026-12-16")

    summary = dashboard.summary(conn)
    assert [e["id"] for e in summary["follow_ups"]["overdue"]] == [old, yesterday]
    assert [e["id"] for e in summary["follow_ups"]["due_soon"]] == [today, soon, in_7]
    assert summary["overdue_count"] == 2


def test_recent_activity_is_the_10_latest_newest_first(conn, make):
    org = make.org()
    jane = make.contact(org)
    ids = [make.activity(contact_id=jane, occurred_at=datetime(2026, 12, 1 + i, 9, 0)) for i in range(12)]
    recent = dashboard.summary(conn)["recent"]
    assert [e["id"] for e in recent] == list(reversed(ids))[:10]


def test_recent_activity_includes_the_apps_own_entries(conn, make):
    org = make.org()
    jane = make.contact(org)
    deal = deals.create(conn, deal_in(org, jane))
    deals.move(conn, deal["id"], "won", 0)
    kinds = {e["kind"] for e in dashboard.summary(conn)["recent"]}
    assert kinds == {"stage_change", "became_customer"}
    assert all(e["auto"] for e in dashboard.summary(conn)["recent"])


def test_the_dashboard_route_has_every_figure(client):
    summary = client.get("/api/dashboard").json()
    assert set(summary) == {
        "today",
        "open_pipeline",
        "expected_revenue",
        "won_this_month",
        "won_last_month",
        "overdue_count",
        "revenue_by_month",
        "revenue_12_months",
        "won_lost_by_month",
        "won_count",
        "lost_count",
        "win_rate",
        "band",
        "funnel",
        "follow_ups",
        "recent",
    }
    assert summary["today"] == "2026-12-14"
    assert set(summary["follow_ups"]) == {"overdue", "due_soon"}
    assert len(summary["revenue_by_month"]) == 12
