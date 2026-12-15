import ast
from datetime import date, datetime
from pathlib import Path

import pytest
from fastapi import HTTPException
from pydantic import ValidationError

from backend import activities, deals
from backend.activities import ActivityCreate, ActivityIn

from .conftest import NOW, activity_rows, error_detail


def errors(exc: ValidationError) -> dict[str, str]:
    return {".".join(str(p) for p in e["loc"]): e["msg"].removeprefix("Value error, ") for e in exc.errors()}


# Fields


def test_type_and_description_are_required():
    with pytest.raises(ValidationError) as exc:
        ActivityCreate.model_validate({"contact_id": 1})
    assert errors(exc.value) == {"kind": "Pick Note, Call or Email", "description": "Enter a description"}


def test_when_it_happened_starts_as_now():
    assert ActivityCreate(contact_id=1, kind="note", description="Hi").occurred_at == NOW


def test_when_it_happened_cant_be_later_than_now():
    with pytest.raises(ValidationError) as exc:
        ActivityCreate(contact_id=1, kind="call", description="Hi", occurred_at="2026-12-14T10:01")
    assert errors(exc.value) == {"occurred_at": "When it happened can't be later than now"}
    assert (
        ActivityCreate(contact_id=1, kind="call", description="Hi", occurred_at="2026-12-14T10:00").occurred_at == NOW
    )


def test_app_entry_kinds_cant_be_logged():
    with pytest.raises(ValidationError):
        ActivityCreate(contact_id=1, kind="stage_change", description="Moved")


# Links


def test_one_logged_on_a_deal_links_the_deal_and_its_main_contact(conn, make):
    org = make.org()
    contact = make.contact(org)
    deal = make.deal(org, contact)
    entry = activities.log(conn, ActivityCreate(deal_id=deal, kind="call", description="Called"))
    assert (entry["deal_id"], entry["contact_id"]) == (deal, contact)
    assert [e["id"] for e in activities.timeline_for_deal(conn, deal)] == [entry["id"]]
    assert [e["id"] for e in activities.timeline_for_contact(conn, contact)] == [entry["id"]]


def test_one_logged_on_a_contact_links_the_contact_only(conn, make):
    contact = make.contact(make.org())
    entry = activities.log(conn, ActivityCreate(contact_id=contact, kind="email", description="Sent"))
    assert (entry["contact_id"], entry["deal_id"]) == (contact, None)


def test_one_logged_from_an_organizations_about_field_links_as_if_logged_there(conn, make):
    # The About field sends the picked contact or deal, so the links are the same.
    org = make.org()
    contact = make.contact(org)
    deal = make.deal(org, contact)
    on_deal = activities.log(conn, ActivityCreate(deal_id=deal, kind="note", description="About the deal"))
    on_contact = activities.log(conn, ActivityCreate(contact_id=contact, kind="note", description="About her"))
    assert (on_deal["deal_id"], on_deal["contact_id"]) == (deal, contact)
    assert (on_contact["deal_id"], on_contact["contact_id"]) == (None, contact)
    org_timeline = {e["id"] for e in activities.timeline_for_organization(conn, org)}
    assert {on_deal["id"], on_contact["id"]} <= org_timeline


def test_logging_needs_a_contact_or_deal(conn):
    with pytest.raises(HTTPException) as exc:
        activities.log(conn, ActivityCreate(kind="note", description="Nothing"))
    assert exc.value.status_code == 422
    assert error_detail(exc)["fields"] == {"about": "Pick a contact or deal"}


def test_editing_cant_change_the_links(conn, make):
    org = make.org()
    contact, other = make.contact(org), make.contact(org)
    entry = activities.log(conn, ActivityCreate(contact_id=contact, kind="note", description="First"))
    # ActivityIn has no link fields, so any sent are ignored.
    data = ActivityIn.model_validate({"kind": "call", "description": "Changed", "contact_id": other})
    edited = activities.edit(conn, entry["id"], data)
    assert edited["contact_id"] == contact
    assert edited["description"] == "Changed"
    assert edited["kind"] == "call"


def test_changing_a_deals_main_contact_later_leaves_past_activities_with_the_old_contact(conn, make):
    org = make.org()
    first, second = make.contact(org), make.contact(org)
    deal = make.deal(org, first)
    entry = activities.log(conn, ActivityCreate(deal_id=deal, kind="note", description="Before"))
    deals.update(
        conn,
        deal,
        deals.DealIn(
            name="Deal", organization_id=org, main_contact_id=second, stage="new", value=1000, close_date="2027-01-15"
        ),
    )
    assert activities.get(conn, entry["id"])["contact_id"] == first
    later = activities.log(conn, ActivityCreate(deal_id=deal, kind="note", description="After"))
    assert later["contact_id"] == second


# Follow-ups


def test_a_follow_up_can_be_marked_done_and_not_done_again(conn, make):
    contact = make.contact(make.org())
    entry = activities.log(
        conn, ActivityCreate(contact_id=contact, kind="call", description="Call back", follow_up_date="2026-12-16")
    )
    assert entry["done"] is False
    assert activities.set_done(conn, entry["id"], True)["done"] is True
    assert activities.set_done(conn, entry["id"], False)["done"] is False


def test_done_needs_a_follow_up_date(conn, make):
    contact = make.contact(make.org())
    entry = activities.log(conn, ActivityCreate(contact_id=contact, kind="note", description="No date", done=True))
    assert entry["done"] is False


# The app's own entries


@pytest.mark.parametrize("action", ["edit", "delete", "done"])
def test_the_apps_own_entries_cant_be_changed(conn, make, action):
    org = make.org()
    deal = make.deal(org, make.contact(org))
    deals.move(conn, deal, "qualified", 0)
    entry = activities.timeline_for_deal(conn, deal)[0]
    assert entry["auto"] is True
    with pytest.raises(HTTPException) as exc:
        if action == "edit":
            activities.edit(conn, entry["id"], ActivityIn(kind="note", description="Hack"))
        elif action == "delete":
            activities.delete(conn, entry["id"])
        else:
            activities.set_done(conn, entry["id"], True)
    assert exc.value.status_code == 403


# Last activity


def test_last_activity_is_the_latest_entry_including_the_apps_own(conn, make):
    org = make.org()
    contact = make.contact(org)
    make.activity(contact_id=contact, occurred_at=datetime(2026, 12, 1, 9, 0))
    make.activity(contact_id=contact, occurred_at=datetime(2026, 12, 5, 9, 0))
    deal = make.deal(org, contact)
    deals.move(conn, deal, "won", 0)  # adds "Became a customer" on the contact, dated now
    assert activities.last_activity_for_contacts(conn)[contact] == NOW


def test_last_activity_uses_when_it_happened_not_the_follow_up_date(conn, make):
    contact = make.contact(make.org())
    make.activity(contact_id=contact, occurred_at=datetime(2026, 12, 3, 9, 0), follow_up_date=date(2026, 12, 20))
    assert activities.last_activity_for_contacts(conn)[contact] == datetime(2026, 12, 3, 9, 0)


def test_last_activity_is_empty_when_there_are_none(conn, make):
    org = make.org()
    contact = make.contact(org)
    assert contact not in activities.last_activity_for_contacts(conn)
    assert org not in activities.last_activity_for_organizations(conn)


def test_an_organizations_last_activity_covers_its_contacts_and_deals(conn, make):
    org = make.org()
    contact = make.contact(org)
    deal = make.deal(org, make.contact(org))
    make.activity(contact_id=contact, occurred_at=datetime(2026, 12, 2, 9, 0))
    make.activity(deal_id=deal, occurred_at=datetime(2026, 12, 6, 9, 0))
    assert activities.last_activity_for_organizations(conn)[org] == datetime(2026, 12, 6, 9, 0)


# Timelines


def test_timelines_are_newest_first(conn, make):
    contact = make.contact(make.org())
    old = make.activity(contact_id=contact, occurred_at=datetime(2026, 11, 1, 9, 0))
    new = make.activity(contact_id=contact, occurred_at=datetime(2026, 12, 1, 9, 0))
    middle = make.activity(contact_id=contact, occurred_at=datetime(2026, 11, 15, 9, 0))
    assert [e["id"] for e in activities.timeline_for_contact(conn, contact)] == [new, middle, old]


def test_an_organizations_timeline_combines_contacts_and_deals_without_duplicates(conn, make):
    org = make.org()
    contact = make.contact(org)
    deal = make.deal(org, contact)
    both = activities.log(conn, ActivityCreate(deal_id=deal, kind="note", description="Both"))["id"]
    contact_only = make.activity(contact_id=contact)
    elsewhere = make.activity(contact_id=make.contact(make.org()))
    ids = [e["id"] for e in activities.timeline_for_organization(conn, org)]
    assert sorted(ids) == sorted([both, contact_only])
    assert elsewhere not in ids


def test_entries_name_their_contact_and_deal(conn, make):
    org = make.org()
    contact = make.contact(org, name="Jane Doe")
    deal = make.deal(org, contact, name="Big order")
    activities.log(conn, ActivityCreate(deal_id=deal, kind="note", description="Hi"))
    entry = activities.timeline_for_organization(conn, org)[0]
    assert (entry["contact_name"], entry["deal_name"]) == ("Jane Doe", "Big order")


def test_add_entry_writes_only_the_apps_own_kinds(conn, make):
    contact = make.contact(make.org())
    activities.add_entry(conn, "became_customer", "Became a customer", contact_id=contact)
    assert activity_rows(conn, contact_id=contact)[0]["occurred_at"] == NOW
    with pytest.raises(ValueError):
        activities.add_entry(conn, "note", "Not allowed", contact_id=contact)


# Structure


def test_activities_imports_no_other_feature():
    source = Path(activities.__file__).read_text()
    imported = set()
    for node in ast.walk(ast.parse(source)):
        if isinstance(node, ast.ImportFrom) and node.module and node.module.startswith("backend"):
            imported.update(alias.name for alias in node.names)
            imported.add(node.module)
        elif isinstance(node, ast.Import):
            imported.update(alias.name for alias in node.names)
    features = {"organizations", "contacts", "deals", "dashboard", "seed", "testing", "main"}
    assert not imported & (features | {f"backend.{f}" for f in features})


# Routes


def test_routes_log_edit_mark_done_and_delete(client, conn, make):
    org = make.org()
    jane = make.contact(org)
    deal = make.deal(org, jane)
    conn.commit()
    created = client.post(
        "/api/activities",
        json={
            "deal_id": deal,
            "kind": "call",
            "description": "Called",
            "occurred_at": "2026-12-14T09:30",
            "follow_up_date": "2026-12-16",
        },
    )
    assert created.status_code == 201
    entry = created.json()
    assert set(entry) >= {
        "id",
        "kind",
        "description",
        "occurred_at",
        "follow_up_date",
        "done",
        "contact_id",
        "contact_name",
        "deal_id",
        "deal_name",
        "from_stage",
        "to_stage",
        "auto",
        "created_at",
        "updated_at",
    }
    assert (entry["deal_id"], entry["contact_id"], entry["auto"]) == (deal, jane, False)

    edited = client.put(
        f"/api/activities/{entry['id']}",
        json={
            "kind": "note",
            "description": "Edited",
            "occurred_at": "2026-12-14T09:00",
            "follow_up_date": "2026-12-16",
        },
    )
    assert edited.json()["description"] == "Edited"
    done = client.patch(f"/api/activities/{entry['id']}/done", json={"done": True})
    assert done.json()["done"] is True
    assert client.get(f"/api/contacts/{jane}/timeline").json()[0]["id"] == entry["id"]
    assert client.get(f"/api/organizations/{org}/timeline").json()[0]["id"] == entry["id"]
    assert client.delete(f"/api/activities/{entry['id']}").status_code == 204
    assert client.get(f"/api/deals/{deal}/timeline").json() == []


def test_an_edit_that_leaves_out_the_time_and_done_keeps_them(client, conn, make):
    jane = make.contact(make.org())
    entry = make.activity(
        contact_id=jane, occurred_at=datetime(2026, 12, 1, 9, 0), follow_up_date=date(2026, 12, 20), done=True
    )
    conn.commit()
    edited = client.put(f"/api/activities/{entry}", json={"kind": "call", "description": "Only the words"})
    assert edited.status_code == 200
    body = edited.json()
    assert (body["kind"], body["description"]) == ("call", "Only the words")
    assert (body["occurred_at"], body["follow_up_date"], body["done"]) == ("2026-12-01T09:00:00", "2026-12-20", True)
    # An empty time keeps the saved one too, rather than moving it to now.
    emptied = client.put(f"/api/activities/{entry}", json={"kind": "call", "description": "x", "occurred_at": None})
    assert emptied.json()["occurred_at"] == "2026-12-01T09:00:00"
    blank = client.put(f"/api/activities/{entry}", json={"kind": "call", "description": "x", "occurred_at": ""})
    assert blank.json()["occurred_at"] == "2026-12-01T09:00:00"
    # Sent fields still win, and clearing the follow-up date clears done.
    cleared = client.put(f"/api/activities/{entry}", json={"kind": "call", "description": "x", "follow_up_date": None})
    assert (cleared.json()["follow_up_date"], cleared.json()["done"]) == (None, False)


def test_routes_refuse_a_future_time_and_a_missing_link(client):
    response = client.post(
        "/api/activities",
        json={"contact_id": None, "kind": "note", "description": "Later", "occurred_at": "2026-12-15T09:00"},
    )
    assert response.status_code == 422
    assert response.json()["fields"] == {"occurred_at": "When it happened can't be later than now"}
    response = client.post("/api/activities", json={"kind": "note", "description": "Nowhere"})
    assert response.status_code == 422
    assert response.json()["fields"] == {"about": "Pick a contact or deal"}


def test_routes_refuse_changes_to_the_apps_own_entries_with_403(client, conn, make):
    org = make.org()
    deal = make.deal(org, make.contact(org))
    deals.move(conn, deal, "won", 0)
    conn.commit()
    entry = client.get(f"/api/deals/{deal}/timeline").json()[0]
    assert client.put(f"/api/activities/{entry['id']}", json={"kind": "note", "description": "x"}).status_code == 403
    assert client.patch(f"/api/activities/{entry['id']}/done", json={"done": True}).status_code == 403
    assert client.delete(f"/api/activities/{entry['id']}").status_code == 403
