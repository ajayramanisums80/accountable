def test_organization_crud_search_and_website_normalization(empty_client):
    res = empty_client.post(
        "/api/organizations",
        json={
            "name": "  Northwind Traders  ",
            "website": "northwind.example",
            "industry": "Logistics",
            "notes": "Key Midwest freight partner",
        },
    )
    assert res.status_code == 201
    org = res.json()
    assert org["name"] == "Northwind Traders"
    assert org["website"] == "https://northwind.example"

    bad_url = empty_client.post(
        "/api/organizations",
        json={"name": "Bad Org", "website": "javascript:alert(1)"},
    )
    assert bad_url.status_code == 422

    blank_name = empty_client.post("/api/organizations", json={"name": "   "})
    assert blank_name.status_code == 422

    # Case-insensitive & whitespace-trimmed duplicate check
    dup = empty_client.post("/api/organizations", json={"name": "northwind traders"})
    assert dup.status_code == 409
    assert "already exists" in dup.json()["detail"].lower()

    updated = empty_client.patch(
        f"/api/organizations/{org['id']}",
        json={"industry": "Freight & Logistics", "notes": "Updated note"},
    )
    assert updated.status_code == 200
    assert updated.json()["industry"] == "Freight & Logistics"

    listed = empty_client.get("/api/organizations", params={"search": "updated"})
    assert listed.status_code == 200
    assert len(listed.json()) == 1
    assert listed.json()[0]["id"] == org["id"]


def test_organization_delete_unlinks_contacts_and_deals(empty_client):
    org = empty_client.post("/api/organizations", json={"name": "Acme Corp"}).json()
    contact = empty_client.post(
        "/api/contacts",
        json={
            "name": "Jane Sample",
            "email": "jane@acme.example",
            "organization_id": org["id"],
            "status": "qualified",
        },
    ).json()
    deal = empty_client.post(
        "/api/deals",
        json={
            "name": "Acme Expansion",
            "organization_id": org["id"],
            "main_contact_id": contact["id"],
            "stage": "Proposal",
            "value": 50000,
            "close_date": "2027-03-15",
        },
    ).json()

    del_res = empty_client.delete(f"/api/organizations/{org['id']}")
    assert del_res.status_code == 200
    assert del_res.json() == {
        "deleted_id": org["id"],
        "unlinked_contacts": 1,
        "unlinked_deals": 1,
    }

    assert empty_client.get(f"/api/organizations/{org['id']}").status_code == 404

    contact_after = empty_client.get(f"/api/contacts/{contact['id']}").json()["contact"]
    assert contact_after["organization_id"] is None
    assert contact_after["organization_name"] is None

    deal_after = empty_client.get(f"/api/deals/{deal['id']}").json()["deal"]
    assert deal_after["organization_id"] is None
    assert deal_after["main_contact_id"] == contact["id"]
