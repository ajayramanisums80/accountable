from datetime import datetime

import pytest
from fastapi import HTTPException
from pydantic import ValidationError

from backend import activities, clock, contacts, deals, organizations
from backend.activities import ActivityCreate
from backend.contacts import ContactIn

from .conftest import NOW, activity_rows, contact_row, deal_row, error_detail


def errors(exc: ValidationError) -> dict[str, str]:
    return {".".join(str(p) for p in e["loc"]): e["msg"].removeprefix("Value error, ") for e in exc.errors()}


def test_name_email_and_organization_are_required():
    with pytest.raises(ValidationError) as exc:
        ContactIn.model_validate({})
    assert errors(exc.value) == {
        "name": "Enter a name",
        "email": "Enter an email address",
        "organization_id": "Pick an organization",
    }


def test_a_new_contact_starts_as_a_lead(conn, make):
    contact = contacts.create(conn, ContactIn(name="Jane", email="jane@acme.com", organization_id=make.org()))
    assert contact["status"] == "lead"


@pytest.mark.parametrize("email", ["jane", "jane@", "@acme.com", "jane@acme", "jane acme.com"])
def test_bad_emails_are_refused(email):
    with pytest.raises(ValidationError) as exc:
        ContactIn(name="Jane", email=email, organization_id=1)
    assert errors(exc.value) == {"email": "Enter an email address such as jane@acme.com"}


def test_a_duplicate_email_is_refused_in_any_case(conn, make):
    org = make.org()
    jane = make.contact(org, name="Jane Doe", email="jane@acme.com")
    with pytest.raises(HTTPException) as exc:
        contacts.create(conn, ContactIn(name="J", email="JANE@Acme.COM", organization_id=org))
    assert exc.value.status_code == 409
    assert error_detail(exc)["message"] == "Jane Doe already uses this email."
    assert error_detail(exc)["details"] == {"reason": "duplicate_email", "contact_id": jane, "contact_name": "Jane Doe"}


def test_a_contact_can_keep_their_own_email_when_edited(conn, make):
    org = make.org()
    jane = make.contact(org, email="jane@acme.com")
    edited = contacts.update(conn, jane, ContactIn(name="Jane", email="Jane@acme.com", organization_id=org))
    assert edited["email"] == "Jane@acme.com"


def test_a_flagged_contact_cant_be_saved_until_an_organization_is_picked(conn, make):
    org = make.org()
    jane = make.contact(org)
    organizations.delete(conn, org)
    assert contacts.get_one(conn, jane)["organization_id"] is None
    with pytest.raises(ValidationError):
        ContactIn.model_validate({"name": "Jane", "email": "jane@acme.com", "organization_id": None})
    new_org = make.org()
    saved = contacts.update(conn, jane, ContactIn(name="Jane", email="jane@acme.com", organization_id=new_org))
    assert saved["organization_id"] == new_org


def test_an_organization_that_doesnt_exist_is_refused(conn):
    with pytest.raises(HTTPException) as exc:
        contacts.create(conn, ContactIn(name="Jane", email="jane@acme.com", organization_id=999))
    assert exc.value.status_code == 422
    assert error_detail(exc)["fields"] == {"organization_id": "Pick an organization"}


class TestMovingOrganization:
    def setup(self, conn, make):
        self.old, self.new = make.org("Old Co"), make.org("New Co")
        self.jane = make.contact(self.old, name="Jane", email="jane@old.com")
        self.open_deal = make.deal(self.old, self.jane, name="Open one", stage="proposal")
        self.won_deal = make.deal(self.old, self.jane, name="Won one", stage="won")
        self.lost_deal = make.deal(self.old, self.jane, name="Lost one", stage="lost")
        self.move = ContactIn(name="Jane", email="jane@old.com", organization_id=self.new)

    def test_returns_a_409_listing_open_deals_at_the_old_one(self, conn, make):
        self.setup(conn, make)
        with pytest.raises(HTTPException) as exc:
            contacts.update(conn, self.jane, self.move)
        assert exc.value.status_code == 409
        assert error_detail(exc)["message"] == "Jane is the main contact on 1 open deal at Old Co."
        assert [d["id"] for d in error_detail(exc)["details"]["deals"]] == [self.open_deal]
        assert contact_row(conn, self.jane)["organization_id"] == self.old

    def test_confirming_clears_them_from_those_deals_which_are_flagged(self, conn, make):
        self.setup(conn, make)
        self.move.confirm_move = True
        saved = contacts.update(conn, self.jane, self.move)
        assert saved["organization_id"] == self.new
        assert deal_row(conn, self.open_deal)["main_contact_id"] is None
        assert deals.get(conn, self.open_deal)["needs_contact"] is True

    def test_won_and_lost_deals_keep_them(self, conn, make):
        self.setup(conn, make)
        self.move.confirm_move = True
        contacts.update(conn, self.jane, self.move)
        assert deal_row(conn, self.won_deal)["main_contact_id"] == self.jane
        assert deal_row(conn, self.lost_deal)["main_contact_id"] == self.jane

    def test_a_contact_with_no_open_deals_moves_without_asking(self, conn, make):
        self.setup(conn, make)
        bob = make.contact(self.old, name="Bob")
        moved = contacts.update(conn, bob, ContactIn(name="Bob", email="bob@old.com", organization_id=self.new))
        assert moved["organization_id"] == self.new


def test_delete_removes_activities_linked_only_to_them_and_unlinks_the_rest(conn, make):
    org = make.org()
    jane = make.contact(org)
    deal = make.deal(org, jane)
    only_hers = make.activity(contact_id=jane)
    shared = activities.log(conn, ActivityCreate(deal_id=deal, kind="note", description="Shared"))["id"]
    assert contacts.delete_impact(conn, jane) == {"activities_deleted": 1, "activities_kept": 1, "deals_unlinked": 1}
    contacts.delete(conn, jane)
    assert activity_rows(conn, id=only_hers) == []
    kept = activity_rows(conn, id=shared)[0]
    assert (kept["contact_id"], kept["deal_id"]) == (None, deal)
    assert deals.get(conn, deal)["needs_contact"] is True


def test_the_tables_figures(conn, make):
    org = make.org("Acme")
    jane = make.contact(org, name="Jane")
    make.contact(org, name="Bob")
    make.activity(contact_id=jane, occurred_at=datetime(2026, 12, 9, 15, 45))
    rows = {r["name"]: r for r in contacts.list_all(conn)}
    assert rows["Jane"]["organization_name"] == "Acme"
    assert rows["Jane"]["last_activity"] == datetime(2026, 12, 9, 15, 45)
    assert rows["Bob"]["last_activity"] is None


def test_the_status_filter(conn, make):
    org = make.org()
    make.contact(org, name="Lead", status="lead")
    make.contact(org, name="Customer", status="customer")
    assert [r["name"] for r in contacts.list_all(conn, "customer")] == ["Customer"]


def test_times_are_kept(conn, make):
    org = make.org()
    jane = contacts.create(conn, ContactIn(name="Jane", email="jane@acme.com", organization_id=org))
    assert jane["created_at"] == jane["updated_at"] == NOW
    later = datetime(2026, 12, 14, 12, 0)
    clock.set_clock(later)
    edited = contacts.update(conn, jane["id"], ContactIn(name="Jane D", email="jane@acme.com", organization_id=org))
    assert (edited["created_at"], edited["updated_at"]) == (NOW, later)


def test_the_page_lists_the_deals_they_lead(conn, make):
    org = make.org()
    jane = make.contact(org)
    deal = make.deal(org, jane, name="Hers")
    make.deal(org, make.contact(org), name="Not hers")
    page = contacts.get_one(conn, jane)
    assert [d["id"] for d in page["deals"]] == [deal]
    assert page["organization_name"] is not None


# Routes


def test_routes_add_read_edit_and_delete(client, conn, make):
    org = make.org("Acme")
    conn.commit()
    created = client.post("/api/contacts", json={"name": "Jane", "email": "jane@acme.com", "organization_id": org})
    assert created.status_code == 201
    jane = created.json()
    assert jane["status"] == "lead"
    assert jane["organization_name"] == "Acme"
    assert set(jane) >= {
        "id",
        "name",
        "email",
        "phone",
        "job_title",
        "organization_id",
        "status",
        "last_activity",
        "created_at",
        "updated_at",
    }
    assert "email_lower" in jane

    listed = client.get("/api/contacts", params={"status": "lead"}).json()
    assert [c["id"] for c in listed] == [jane["id"]]
    assert client.get("/api/contacts", params={"status": "customer"}).json() == []

    page = client.get(f"/api/contacts/{jane['id']}").json()
    assert page["deals"] == []

    edited = client.put(
        f"/api/contacts/{jane['id']}",
        json={"name": "Jane Doe", "email": "jane@acme.com", "organization_id": org, "status": "qualified"},
    )
    assert edited.json()["status"] == "qualified"
    assert client.get(f"/api/contacts/{jane['id']}/timeline").json() == []
    assert client.get(f"/api/contacts/{jane['id']}/delete-impact").json() == {
        "activities_deleted": 0,
        "activities_kept": 0,
        "deals_unlinked": 0,
    }
    assert client.delete(f"/api/contacts/{jane['id']}").status_code == 204
    assert client.get(f"/api/contacts/{jane['id']}").status_code == 404


def test_the_move_route_needs_confirming(client, conn, make):
    old, new = make.org("Old"), make.org("New")
    jane = make.contact(old, name="Jane", email="jane@old.com")
    deal = make.deal(old, jane, name="Open one")
    conn.commit()
    body = {"name": "Jane", "email": "jane@old.com", "organization_id": new}
    refused = client.put(f"/api/contacts/{jane}", json=body)
    assert refused.status_code == 409
    assert refused.json()["details"]["reason"] == "move"
    assert [d["name"] for d in refused.json()["details"]["deals"]] == ["Open one"]
    confirmed = client.put(f"/api/contacts/{jane}", json={**body, "confirm_move": True})
    assert confirmed.status_code == 200
    assert client.get(f"/api/deals/{deal}").json()["needs_contact"] is True


def test_the_duplicate_route_gives_the_existing_contacts_id_and_name(client, conn, make):
    org = make.org()
    jane = make.contact(org, name="Jane Doe", email="jane@acme.com")
    conn.commit()
    response = client.post("/api/contacts", json={"name": "J", "email": "Jane@ACME.com", "organization_id": org})
    assert response.status_code == 409
    assert response.json() == {
        "message": "Jane Doe already uses this email.",
        "details": {"reason": "duplicate_email", "contact_id": jane, "contact_name": "Jane Doe"},
    }
