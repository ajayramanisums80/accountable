def test_contact_crud_filters_and_validation(empty_client):
    org = empty_client.post("/api/organizations", json={"name": "Harborline"}).json()

    c1 = empty_client.post(
        "/api/contacts",
        json={
            "name": "Alice Lead",
            "email": "  Alice@Harborline.example ",
            "phone": "+1-555-0100",
            "job_title": "Buyer",
            "organization_id": org["id"],
            "status": "lead",
        },
    )
    assert c1.status_code == 201
    c1_data = c1.json()
    assert c1_data["email"] == "Alice@Harborline.example"

    c2 = empty_client.post(
        "/api/contacts",
        json={
            "name": "Bob Customer",
            "email": "bob@harborline.example",
            "organization_id": org["id"],
            "status": "customer",
        },
    )
    assert c2.status_code == 201

    # Duplicate CI email rejected
    dup = empty_client.post(
        "/api/contacts",
        json={
            "name": "Clone",
            "email": "alice@harborline.example",
            "organization_id": org["id"],
            "status": "lead",
        },
    )
    assert dup.status_code == 409

    # Missing or invalid org rejected on create and edit
    bad_org = empty_client.post(
        "/api/contacts",
        json={"name": "No Org", "email": "noorg@example.com", "organization_id": 9999},
    )
    assert bad_org.status_code == 422

    bad_edit = empty_client.patch(
        f"/api/contacts/{c1_data['id']}",
        json={"organization_id": None},
    )
    assert bad_edit.status_code == 422

    bad_email = empty_client.post(
        "/api/contacts",
        json={"name": "Bad Email", "email": "not-an-email", "organization_id": org["id"]},
    )
    assert bad_email.status_code == 422

    # Status filter and text search
    leads = empty_client.get("/api/contacts", params={"status": "lead"}).json()
    assert [c["id"] for c in leads] == [c1_data["id"]]

    by_org_name = empty_client.get("/api/contacts", params={"search": "harborline"}).json()
    assert len(by_org_name) == 2

    # Update contact fields, validate duplicate email and unlinked contact org requirement
    updated = empty_client.patch(
        f"/api/contacts/{c1_data['id']}",
        json={
            "name": "Alice Updated",
            "phone": "+1-555-0199",
            "job_title": "Director",
            "status": "qualified",
            "organization_id": org["id"],
        },
    )
    assert updated.status_code == 200
    assert updated.json()["name"] == "Alice Updated"
    assert updated.json()["status"] == "qualified"

    dup_patch = empty_client.patch(
        f"/api/contacts/{c1_data['id']}",
        json={"email": "bob@harborline.example"},
    )
    assert dup_patch.status_code == 409

    detail = empty_client.get(f"/api/contacts/{c1_data['id']}")
    assert detail.status_code == 200
    assert detail.json()["organization"]["id"] == org["id"]


def test_contact_delete_removes_activities_and_unlinks_deals(empty_client):
    org = empty_client.post("/api/organizations", json={"name": "Kestrel"}).json()
    contact = empty_client.post(
        "/api/contacts",
        json={
            "name": "Claire",
            "email": "claire@kestrel.example",
            "organization_id": org["id"],
            "status": "qualified",
        },
    ).json()
    deal = empty_client.post(
        "/api/deals",
        json={
            "name": "Kestrel Annual",
            "organization_id": org["id"],
            "main_contact_id": contact["id"],
            "stage": "Qualified",
            "value": 30000,
            "close_date": "2027-04-01",
        },
    ).json()
    act = empty_client.post(
        "/api/activities",
        json={
            "kind": "call",
            "contact_id": contact["id"],
            "description": "Intro discovery call",
            "occurred_at": "2026-12-01T10:00:00",
        },
    ).json()

    res = empty_client.delete(f"/api/contacts/{contact['id']}")
    assert res.status_code == 200
    assert res.json() == {
        "deleted_id": contact["id"],
        "deleted_activities": 1,
        "unlinked_deals": 1,
    }

    assert empty_client.get(f"/api/contacts/{contact['id']}").status_code == 404
    assert (
        empty_client.patch(f"/api/activities/{act['id']}", json={"description": "x"}).status_code
        == 404
    )

    deal_after = empty_client.get(f"/api/deals/{deal['id']}").json()["deal"]
    assert deal_after["main_contact_id"] is None
    assert deal_after["organization_id"] == org["id"]
