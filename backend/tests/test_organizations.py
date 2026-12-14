from datetime import datetime

import pytest
from pydantic import ValidationError

from backend import clock, contacts, deals, organizations
from backend.organizations import OrganizationIn

from .conftest import NOW, contact_row, deal_row


def errors(exc: ValidationError) -> dict[str, str]:
    return {".".join(str(p) for p in e["loc"]): e["msg"].removeprefix("Value error, ") for e in exc.errors()}


def test_name_is_required():
    with pytest.raises(ValidationError) as exc:
        OrganizationIn(name="  ")
    assert errors(exc.value) == {"name": "Enter a name"}


@pytest.mark.parametrize("website", ["acme.com", "https://acme.com", "http://www.acme.co.uk/about", "sub.acme.io"])
def test_sensible_websites_pass(website):
    assert OrganizationIn(name="Acme", website=website).website == website


@pytest.mark.parametrize("website", ["acme", "not a site", "ftp://acme.com", "https://", "acme.c"])
def test_bad_websites_are_refused(website):
    with pytest.raises(ValidationError) as exc:
        OrganizationIn(name="Acme", website=website)
    assert errors(exc.value) == {"website": "Enter a web address such as acme.com"}


def test_a_new_record_gets_its_times_and_an_edit_changes_only_updated(conn):
    org = organizations.create(conn, OrganizationIn(name="Acme"))
    assert org["created_at"] == org["updated_at"] == NOW
    later = datetime(2026, 12, 14, 11, 30)
    clock.set_clock(later)
    edited = organizations.update(conn, org["id"], OrganizationIn(name="Acme Ltd"))
    assert edited["created_at"] == NOW
    assert edited["updated_at"] == later


def test_delete_keeps_its_contacts_and_deals_unlinked_and_flagged(conn, make):
    org = make.org()
    contact = make.contact(org)
    deal = make.deal(org, contact)
    impact = organizations.delete_impact(conn, org)
    assert impact == {"contacts": 1, "deals": 1}
    organizations.delete(conn, org)
    assert contact_row(conn, contact)["organization_id"] is None
    assert deal_row(conn, deal)["organization_id"] is None
    assert contacts.list_all(conn)[0]["organization_id"] is None
    assert deals.get(conn, deal)["needs_organization"] is True
    assert organizations.list_all(conn) == []


def test_the_tables_figures(conn, make):
    org = make.org("Acme")
    first, second = make.contact(org), make.contact(org)
    make.deal(org, first, value=1000)
    make.deal(org, second, value=2500, stage="proposal")
    make.deal(org, first, value=9000, stage="won")
    make.deal(org, first, value=7000, stage="lost")
    row = organizations.list_all(conn)[0]
    assert row["contact_count"] == 2
    assert row["open_deal_count"] == 2
    assert row["open_pipeline"] == 3500


def test_last_activity_covers_current_contacts_and_deals_and_stops_for_one_who_moved(conn, make):
    org, other = make.org("Acme"), make.org("Other")
    stays = make.contact(org)
    leaves = make.contact(org)
    deal = make.deal(org, stays)
    make.activity(deal_id=deal, occurred_at=datetime(2026, 12, 1, 9, 0))
    make.activity(contact_id=leaves, occurred_at=datetime(2026, 12, 8, 9, 0))

    def last():
        return {o["name"]: o["last_activity"] for o in organizations.list_all(conn)}

    assert last()["Acme"] == datetime(2026, 12, 8, 9, 0)
    contacts.update(
        conn,
        leaves,
        contacts.ContactIn(name="Leaver", email="leaver@example.com", organization_id=other),
    )
    assert last()["Acme"] == datetime(2026, 12, 1, 9, 0)
    assert last()["Other"] == datetime(2026, 12, 8, 9, 0)


def test_the_pages_four_figures(conn, make):
    org = make.org()
    contact = make.contact(org)
    make.contact(org)
    make.deal(org, contact, value=1000)
    make.deal(org, contact, value=4000, stage="negotiation")
    make.deal(org, contact, value=9000, stage="won")
    make.deal(org, contact, value=7000, stage="lost")
    page = organizations.get_one(conn, org)
    assert page["figures"] == {"contact_count": 2, "open_deal_count": 2, "open_pipeline": 5000, "revenue_won": 9000}
    assert len(page["contacts"]) == 2
    assert len(page["deals"]) == 4


# Routes


def test_routes_add_read_edit_and_delete(client):
    created = client.post("/api/organizations", json={"name": " Acme ", "website": "acme.com", "industry": "Retail"})
    assert created.status_code == 201
    org = created.json()
    assert org["name"] == "Acme"
    assert set(org) >= {"id", "name", "website", "industry", "notes", "created_at", "updated_at"}

    listed = client.get("/api/organizations").json()
    assert set(listed[0]) >= {"contact_count", "open_deal_count", "open_pipeline", "last_activity"}

    page = client.get(f"/api/organizations/{org['id']}").json()
    assert set(page["figures"]) == {"contact_count", "open_deal_count", "open_pipeline", "revenue_won"}
    assert page["contacts"] == [] and page["deals"] == []

    edited = client.put(f"/api/organizations/{org['id']}", json={"name": "Acme Ltd"})
    assert edited.status_code == 200 and edited.json()["name"] == "Acme Ltd"
    assert edited.json()["website"] is None

    assert client.get(f"/api/organizations/{org['id']}/delete-impact").json() == {"contacts": 0, "deals": 0}
    assert client.get(f"/api/organizations/{org['id']}/timeline").json() == []
    assert client.delete(f"/api/organizations/{org['id']}").status_code == 204
    assert client.get(f"/api/organizations/{org['id']}").status_code == 404


def test_routes_refuse_bad_fields_with_messages(client):
    response = client.post("/api/organizations", json={"website": "nope"})
    assert response.status_code == 422
    assert response.json()["fields"] == {"name": "Enter a name", "website": "Enter a web address such as acme.com"}


def test_routes_answer_404_for_a_missing_organization(client):
    assert client.put("/api/organizations/999", json={"name": "X"}).status_code == 404
    assert client.delete("/api/organizations/999").status_code == 404
    assert client.get("/api/organizations/999/timeline").status_code == 404
