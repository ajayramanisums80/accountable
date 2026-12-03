import datetime as dt

from backend.app.db.seed import reset_and_seed, seed_if_empty


def _shift_months(anchor: dt.date, months_delta: int, day: int = 10) -> str:
    total = anchor.year * 12 + (anchor.month - 1) + months_delta
    y, m_idx = divmod(total, 12)
    return dt.date(y, m_idx + 1, day).isoformat()


def test_dashboard_kpis_funnel_chart_and_followups(empty_client, today_date):
    org = empty_client.post("/api/organizations", json={"name": "Metric Corp"}).json()
    contact = empty_client.post(
        "/api/contacts",
        json={"name": "Sam Metric", "email": "sam@metric.example", "organization_id": org["id"]},
    ).json()

    yesterday = (today_date - dt.timedelta(days=1)).isoformat()
    today_iso = today_date.isoformat()
    tomorrow = (today_date + dt.timedelta(days=1)).isoformat()

    # Open deal in Proposal with manual probability 33% -> round(1000 * 33 / 100) = 330
    empty_client.post(
        "/api/deals",
        json={
            "name": "Open Overdue Proposal",
            "organization_id": org["id"],
            "main_contact_id": contact["id"],
            "stage": "Proposal",
            "value": 1000,
            "probability": 33,
            "close_date": yesterday,
        },
    )
    # Open deal in Negotiation (default 75%) due today (not overdue)
    empty_client.post(
        "/api/deals",
        json={
            "name": "Open Negotiation",
            "organization_id": org["id"],
            "main_contact_id": contact["id"],
            "stage": "Negotiation",
            "value": 2000,
            "close_date": today_iso,
        },
    )
    # Won deal this month
    empty_client.post(
        "/api/deals",
        json={
            "name": "Won Recent",
            "organization_id": org["id"],
            "main_contact_id": contact["id"],
            "stage": "Won",
            "value": 5000,
            "close_date": today_iso,
        },
    )
    # Won deal 14 months ago (excluded from trailing 12-month won KPI & chart)
    empty_client.post(
        "/api/deals",
        json={
            "name": "Won Too Old",
            "organization_id": org["id"],
            "main_contact_id": contact["id"],
            "stage": "Won",
            "value": 99000,
            "close_date": _shift_months(today_date, -14),
        },
    )
    # Lost deal this month (excluded from won chart and open pipeline)
    empty_client.post(
        "/api/deals",
        json={
            "name": "Lost Deal",
            "organization_id": org["id"],
            "main_contact_id": contact["id"],
            "stage": "Lost",
            "value": 4000,
            "close_date": today_iso,
        },
    )

    # Follow-ups: 1 overdue, 1 due today, 1 upcoming tomorrow, 1 done
    empty_client.post(
        "/api/activities",
        json={
            "kind": "call",
            "contact_id": contact["id"],
            "description": "Upcoming tomorrow",
            "occurred_at": f"{today_iso}T09:00:00",
            "follow_up_date": tomorrow,
        },
    )
    empty_client.post(
        "/api/activities",
        json={
            "kind": "email",
            "contact_id": contact["id"],
            "description": "Due today",
            "occurred_at": f"{today_iso}T09:05:00",
            "follow_up_date": today_iso,
        },
    )
    empty_client.post(
        "/api/activities",
        json={
            "kind": "note",
            "contact_id": contact["id"],
            "description": "Overdue task",
            "occurred_at": f"{today_iso}T09:10:00",
            "follow_up_date": yesterday,
        },
    )
    empty_client.post(
        "/api/activities",
        json={
            "kind": "call",
            "contact_id": contact["id"],
            "description": "Completed task",
            "occurred_at": f"{today_iso}T09:15:00",
            "follow_up_date": yesterday,
            "follow_up_done": True,
        },
    )

    dash = empty_client.get("/api/dashboard").json()
    assert dash["kpis"] == {
        "open_pipeline_value": 3000,
        "open_deals_count": 2,
        "expected_revenue": 1830,  # 330 + 1500
        "won_last_12_months_value": 5000,
        "won_last_12_months_count": 1,
        "open_follow_ups_count": 3,
        "overdue_follow_ups_count": 1,
    }

    funnel = {item["stage"]: item for item in dash["stage_funnel"]}
    assert list(funnel.keys()) == ["New", "Qualified", "Proposal", "Negotiation", "Won"]
    assert funnel["Proposal"] == {"stage": "Proposal", "count": 1, "value": 1000}
    assert funnel["Negotiation"] == {"stage": "Negotiation", "count": 1, "value": 2000}
    assert funnel["Won"] == {"stage": "Won", "count": 2, "value": 104000}

    assert len(dash["monthly_won"]) == 12
    current_month_bucket = dash["monthly_won"][-1]
    assert current_month_bucket["revenue_won"] == 5000
    assert current_month_bucket["deals_won"] == 1

    # Open follow-ups sorted overdue first, then ascending follow_up_date
    fu = dash["open_follow_ups"]
    assert [f["description"] for f in fu] == ["Overdue task", "Due today", "Upcoming tomorrow"]
    assert [f["is_follow_up_overdue"] for f in fu] == [True, False, False]


def test_seeder_idempotency_and_reset(seeded_client):
    client, engine = seeded_client
    orgs = client.get("/api/organizations").json()
    assert 8 <= len(orgs) <= 10
    assert len(client.get("/api/contacts").json()) >= 16
    assert len(client.get("/api/deals").json()) >= 20

    # Second seed_if_empty call does not duplicate rows
    assert seed_if_empty(engine) is False
    assert len(client.get("/api/organizations").json()) == len(orgs)

    # Mutate data, then reset cleanly
    client.post("/api/organizations", json={"name": "Temporary Org"})
    assert len(client.get("/api/organizations").json()) == len(orgs) + 1

    counts = reset_and_seed(engine)
    assert counts["organizations"] == len(orgs)
    assert len(client.get("/api/organizations").json()) == len(orgs)
