def test_activity_crud_system_protection_and_org_rollup(empty_client):
    org = empty_client.post("/api/organizations", json={"name": "Alderwood"}).json()
    contact = empty_client.post(
        "/api/contacts",
        json={"name": "Nora", "email": "nora@alderwood.example", "organization_id": org["id"]},
    ).json()
    deal = empty_client.post(
        "/api/deals",
        json={
            "name": "Alderwood Advisory",
            "organization_id": org["id"],
            "main_contact_id": contact["id"],
            "stage": "New",
            "value": 45000,
            "close_date": "2027-03-01",
        },
    ).json()

    # Orphaned activity rejected
    orphan = empty_client.post(
        "/api/activities",
        json={
            "kind": "note",
            "description": "Missing parent",
            "occurred_at": "2026-12-01T09:00:00",
        },
    )
    assert orphan.status_code == 422

    # Activity linked to BOTH contact & deal should appear ONCE in org rolled-up timeline
    both_act = empty_client.post(
        "/api/activities",
        json={
            "kind": "call",
            "contact_id": contact["id"],
            "deal_id": deal["id"],
            "description": "Joint kickoff call",
            "occurred_at": "2026-12-01T10:00:00",
            "follow_up_date": "2026-12-10",
        },
    ).json()

    contact_only = empty_client.post(
        "/api/activities",
        json={
            "kind": "email",
            "contact_id": contact["id"],
            "description": "Sent case study",
            "occurred_at": "2026-12-02T11:00:00",
        },
    ).json()

    # Move deal to trigger system stage_change activity
    empty_client.post(f"/api/deals/{deal['id']}/move", json={"stage": "Qualified", "position": 0})

    org_detail = empty_client.get(f"/api/organizations/{org['id']}").json()
    timeline = org_detail["timeline"]
    assert len(timeline) == 3
    ids = [a["id"] for a in timeline]
    assert len(set(ids)) == 3  # Deduplicated

    # Newest first: stage_change (now), email (Dec 02), joint call (Dec 01)
    sys_entry = next(a for a in timeline if a["is_system"])
    assert sys_entry["description"] == "Moved from New to Qualified"

    # System entries cannot be edited or deleted (400)
    assert (
        empty_client.patch(
            f"/api/activities/{sys_entry['id']}", json={"description": "Hack"}
        ).status_code
        == 400
    )
    assert empty_client.delete(f"/api/activities/{sys_entry['id']}").status_code == 400

    # Manual entry editable & follow-up toggleable & deletable
    patched = empty_client.patch(
        f"/api/activities/{both_act['id']}",
        json={"description": "Updated kickoff call", "follow_up_done": True},
    )
    assert patched.status_code == 200
    assert patched.json()["description"] == "Updated kickoff call"
    assert patched.json()["follow_up_done"] is True

    deleted = empty_client.delete(f"/api/activities/{contact_only['id']}")
    assert deleted.status_code == 200
    assert len(empty_client.get(f"/api/organizations/{org['id']}").json()["timeline"]) == 2
