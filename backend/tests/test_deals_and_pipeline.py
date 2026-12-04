import datetime as dt


def test_deal_validation_stage_probability_and_close_date_rules(empty_client):
    org_a = empty_client.post("/api/organizations", json={"name": "Org A"}).json()
    org_b = empty_client.post("/api/organizations", json={"name": "Org B"}).json()
    contact_a = empty_client.post(
        "/api/contacts",
        json={"name": "A One", "email": "a1@example.com", "organization_id": org_a["id"]},
    ).json()
    contact_b = empty_client.post(
        "/api/contacts",
        json={"name": "B One", "email": "b1@example.com", "organization_id": org_b["id"]},
    ).json()

    # Mismatched org/contact rejected
    mismatch = empty_client.post(
        "/api/deals",
        json={
            "name": "Cross Org",
            "organization_id": org_a["id"],
            "main_contact_id": contact_b["id"],
            "stage": "New",
            "value": 10000,
            "close_date": "2027-01-15",
        },
    )
    assert mismatch.status_code == 422

    # Negative value & bad probability rejected
    assert (
        empty_client.post(
            "/api/deals",
            json={
                "name": "Neg",
                "organization_id": org_a["id"],
                "main_contact_id": contact_a["id"],
                "stage": "New",
                "value": -10,
                "close_date": "2027-01-15",
            },
        ).status_code
        == 422
    )
    assert (
        empty_client.post(
            "/api/deals",
            json={
                "name": "Bad Prob",
                "organization_id": org_a["id"],
                "main_contact_id": contact_a["id"],
                "stage": "New",
                "value": 1000,
                "probability": 101,
                "close_date": "2027-01-15",
            },
        ).status_code
        == 422
    )

    # Default probabilities across all 6 stages
    expected_defaults = {
        "New": 10,
        "Qualified": 25,
        "Proposal": 50,
        "Negotiation": 75,
        "Won": 100,
        "Lost": 0,
    }
    for stage, prob in expected_defaults.items():
        created = empty_client.post(
            "/api/deals",
            json={
                "name": f"Deal {stage}",
                "organization_id": org_a["id"],
                "main_contact_id": contact_a["id"],
                "stage": stage,
                "value": 10000,
                "close_date": "2027-02-01",
            },
        )
        assert created.status_code == 201
        assert created.json()["probability"] == prob

    # Custom probability preserved on non-stage edit; reset on stage change
    d = empty_client.post(
        "/api/deals",
        json={
            "name": "Custom Prob Deal",
            "organization_id": org_a["id"],
            "main_contact_id": contact_a["id"],
            "stage": "Proposal",
            "value": 20000,
            "probability": 65,
            "close_date": "2027-05-01",
        },
    ).json()
    assert d["probability"] == 65
    assert d["expected_revenue"] == 13000

    edited_same_stage = empty_client.patch(
        f"/api/deals/{d['id']}",
        json={"name": "Renamed Custom Deal"},
    ).json()
    assert edited_same_stage["probability"] == 65

    today_str = dt.date.today().isoformat()
    moved_won = empty_client.patch(
        f"/api/deals/{d['id']}",
        json={"stage": "Won"},
    ).json()
    assert moved_won["probability"] == 100
    assert moved_won["close_date"] == today_str

    # Reopening keeps close_date as-is and sets stage default probability
    reopened = empty_client.patch(
        f"/api/deals/{d['id']}",
        json={"stage": "Negotiation"},
    ).json()
    assert reopened["probability"] == 75
    assert reopened["close_date"] == today_str


def test_pipeline_ordering_top_insert_move_and_delete(empty_client):
    org = empty_client.post("/api/organizations", json={"name": "Suncrest"}).json()
    contact = empty_client.post(
        "/api/contacts",
        json={"name": "Tessa", "email": "tessa@suncrest.example", "organization_id": org["id"]},
    ).json()

    d1 = empty_client.post(
        "/api/deals",
        json={
            "name": "First",
            "organization_id": org["id"],
            "main_contact_id": contact["id"],
            "stage": "New",
            "value": 10000,
            "close_date": "2027-02-01",
        },
    ).json()
    d2 = empty_client.post(
        "/api/deals",
        json={
            "name": "Second",
            "organization_id": org["id"],
            "main_contact_id": contact["id"],
            "stage": "New",
            "value": 20000,
            "close_date": "2027-02-01",
        },
    ).json()
    d3 = empty_client.post(
        "/api/deals",
        json={
            "name": "Third",
            "organization_id": org["id"],
            "main_contact_id": contact["id"],
            "stage": "New",
            "value": 30000,
            "close_date": "2027-02-01",
        },
    ).json()

    # Latest created should sit at top (position 0): d3, d2, d1
    new_list = empty_client.get("/api/deals", params={"stage": "New"}).json()
    assert [d["id"] for d in new_list] == [d3["id"], d2["id"], d1["id"]]
    assert [d["position"] for d in new_list] == [0, 1, 2]

    # Same-column move: d3 from 0 -> 2 (bottom)
    empty_client.post(f"/api/deals/{d3['id']}/move", json={"stage": "New", "position": 2})
    reordered = empty_client.get("/api/deals", params={"stage": "New"}).json()
    assert [d["id"] for d in reordered] == [d2["id"], d1["id"], d3["id"]]
    assert [d["position"] for d in reordered] == [0, 1, 2]
    # Same-column move must not create stage_change activity
    assert empty_client.get(f"/api/deals/{d3['id']}").json()["timeline"] == []

    # Cross-column move creates read-only stage_change and reindexes source
    moved = empty_client.post(
        f"/api/deals/{d2['id']}/move",
        json={"stage": "Won", "position": 0},
    ).json()
    assert moved["stage"] == "Won"
    assert moved["probability"] == 100
    assert moved["close_date"] == dt.date.today().isoformat()

    source_after = empty_client.get("/api/deals", params={"stage": "New"}).json()
    assert [d["id"] for d in source_after] == [d1["id"], d3["id"]]
    assert [d["position"] for d in source_after] == [0, 1]

    detail = empty_client.get(f"/api/deals/{d2['id']}").json()
    assert len(detail["timeline"]) == 1
    sys_act = detail["timeline"][0]
    assert sys_act["is_system"] is True
    assert sys_act["kind"] == "stage_change"
    assert sys_act["description"] == "Moved from New to Won"

    # Deleting deal removes its linked activities
    empty_client.post(
        "/api/activities",
        json={
            "kind": "note",
            "deal_id": d2["id"],
            "description": "Closing note",
            "occurred_at": "2026-12-02T12:00:00",
        },
    )
    del_res = empty_client.delete(f"/api/deals/{d2['id']}")
    assert del_res.status_code == 200
    assert del_res.json() == {"deleted_id": d2["id"], "deleted_activities": 2}


def test_deal_overflow_null_patch_insert_at_and_delete_reindex(empty_client):
    org = empty_client.post("/api/organizations", json={"name": "Scale Org"}).json()
    contact = empty_client.post(
        "/api/contacts",
        json={"name": "Sam Scale", "email": "sam@scale.example", "organization_id": org["id"]},
    ).json()

    # Signed 64-bit overflow value and path ID reject cleanly with 422 instead of 500
    overflow_res = empty_client.post(
        "/api/deals",
        json={
            "name": "Overflow Deal",
            "organization_id": org["id"],
            "main_contact_id": contact["id"],
            "stage": "New",
            "value": 10**20,
            "close_date": "2027-02-01",
        },
    )
    assert overflow_res.status_code == 422
    assert empty_client.get(f"/api/deals/{10**20}").status_code == 422

    # insert_at places new deal at explicit slot while keeping positions contiguous
    first = empty_client.post(
        "/api/deals",
        json={
            "name": "Slot 0",
            "organization_id": org["id"],
            "main_contact_id": contact["id"],
            "stage": "New",
            "value": 1000,
            "close_date": "2027-02-01",
        },
    ).json()
    second = empty_client.post(
        "/api/deals",
        json={
            "name": "Bottom Slot",
            "organization_id": org["id"],
            "main_contact_id": contact["id"],
            "stage": "New",
            "value": 2000,
            "close_date": "2027-02-01",
            "insert_at": 1,
        },
    ).json()
    middle = empty_client.post(
        "/api/deals",
        json={
            "name": "Middle Slot",
            "organization_id": org["id"],
            "main_contact_id": contact["id"],
            "stage": "New",
            "value": 3000,
            "close_date": "2027-02-01",
            "insert_at": 1,
        },
    ).json()
    ordered = empty_client.get("/api/deals", params={"stage": "New"}).json()
    assert [d["id"] for d in ordered] == [first["id"], middle["id"], second["id"]]
    assert [d["position"] for d in ordered] == [0, 1, 2]

    # Explicit null on required scalar fields rejects with 422
    assert empty_client.patch(f"/api/deals/{first['id']}", json={"value": None}).status_code == 422
    assert (
        empty_client.patch(f"/api/deals/{first['id']}", json={"probability": None}).status_code
        == 422
    )
    # Changing stage with probability=None resets probability to new stage default
    stage_reset = empty_client.patch(
        f"/api/deals/{first['id']}", json={"stage": "Qualified", "probability": None}
    )
    assert stage_reset.status_code == 200
    assert stage_reset.json()["probability"] == 25
    empty_client.patch(f"/api/deals/{first['id']}", json={"stage": "New"})

    # Deleting position 0 reindexes remaining positions to 0, 1
    assert empty_client.delete(f"/api/deals/{first['id']}").status_code == 200
    after_delete = empty_client.get("/api/deals", params={"stage": "New"}).json()
    assert [d["id"] for d in after_delete] == [middle["id"], second["id"]]
    assert [d["position"] for d in after_delete] == [0, 1]
