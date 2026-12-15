import json
from datetime import date, datetime

import pytest
from fastapi import HTTPException
from pydantic import ValidationError

from backend import activities, clock, contacts, deals
from backend.activities import ActivityCreate
from backend.config import ROOT
from backend.deals import DealIn

from .conftest import NOW, TODAY, activity_rows, contact_row, deal_row, error_detail


def errors(exc: ValidationError) -> dict[str, str]:
    return {".".join(str(p) for p in e["loc"]): e["msg"].removeprefix("Value error, ") for e in exc.errors()}


def deal_in(org, contact, **values) -> DealIn:
    fields = {
        "name": "Deal",
        "organization_id": org,
        "main_contact_id": contact,
        "value": 1000,
        "close_date": "2027-01-15",
    }
    return DealIn.model_validate({**fields, **values})


def column(conn, stage) -> list[int]:
    return [c["id"] for c in next(col for col in deals.pipeline(conn)["columns"] if col["stage"] == stage)["cards"]]


@pytest.fixture
def acme(make):
    org = make.org("Acme")
    return org, make.contact(org, name="Jane")


# Stage list


def test_the_stage_list_matches_the_shared_file():
    shared = json.loads((ROOT / "shared" / "stages.json").read_text())
    assert deals.STAGE_KEYS == ["new", "qualified", "proposal", "negotiation", "won", "lost"]
    assert deals.USUAL_PROBABILITY == {s["key"]: s["probability"] for s in shared}
    assert deals.USUAL_PROBABILITY == {
        "new": 10,
        "qualified": 25,
        "proposal": 50,
        "negotiation": 75,
        "won": 100,
        "lost": 0,
    }
    assert deals.OPEN_STAGES == ["new", "qualified", "proposal", "negotiation"]


# Fields


def test_required_fields():
    with pytest.raises(ValidationError) as exc:
        DealIn.model_validate({})
    assert errors(exc.value) == {
        "name": "Enter a name",
        "organization_id": "Pick an organization",
        "main_contact_id": "Pick a main contact",
        "value": "Enter a whole number of dollars, such as 12500",
        "close_date": "Enter a close date",
    }


@pytest.mark.parametrize("value", [-1, 10.5, "12.5", "abc", "-3"])
def test_value_cant_be_negative_or_a_fraction(value):
    with pytest.raises(ValidationError) as exc:
        deal_in(1, 1, value=value)
    assert errors(exc.value) == {"value": "Enter a whole number of dollars, such as 12500"}


def test_value_can_be_zero():
    assert deal_in(1, 1, value=0).value == 0


def test_value_is_at_most_a_trillion_dollars():
    assert deal_in(1, 1, value=deals.MAX_VALUE).value == 1_000_000_000_000
    with pytest.raises(ValidationError) as exc:
        deal_in(1, 1, value=deals.MAX_VALUE + 1)
    assert errors(exc.value) == {"value": "Enter a value up to $1,000,000,000,000"}


def test_a_huge_value_is_refused_with_a_message_not_a_crash(client, conn, acme):
    org, jane = acme
    conn.commit()
    body = {"name": "Huge", "organization_id": org, "main_contact_id": jane, "close_date": "2027-01-10"}
    response = client.post("/api/deals", json={**body, "value": 10**20})
    assert response.status_code == 422
    assert response.json()["fields"] == {"value": "Enter a value up to $1,000,000,000,000"}


@pytest.mark.parametrize("probability", [-1, 101, 50.5])
def test_probability_must_be_0_to_100(probability):
    with pytest.raises(ValidationError) as exc:
        deal_in(1, 1, probability=probability)
    assert errors(exc.value) == {"probability": "Enter a whole percentage from 0 to 100"}


# Rule 1: probability


@pytest.mark.parametrize("stage", ["new", "qualified", "proposal", "negotiation", "won", "lost"])
def test_each_stage_sets_its_usual_probability_on_create(conn, acme, stage):
    deal = deals.create(conn, deal_in(*acme, stage=stage))
    assert deal["probability"] == deals.USUAL_PROBABILITY[stage]


def test_each_stage_sets_its_usual_probability_on_a_form_edit_and_a_move(conn, acme):
    deal = deals.create(conn, deal_in(*acme))
    edited = deals.update(conn, deal["id"], deal_in(*acme, stage="proposal", probability=10))
    assert edited["probability"] == 50
    moved = deals.move(conn, deal["id"], "negotiation", 0)["deal"]
    assert moved["probability"] == 75


def test_a_typed_probability_survives_an_edit_that_keeps_the_stage_and_is_replaced_when_it_changes(conn, acme):
    deal = deals.create(conn, deal_in(*acme, stage="qualified"))
    kept = deals.update(conn, deal["id"], deal_in(*acme, stage="qualified", probability=40))
    assert kept["probability"] == 40
    renamed = deals.update(conn, deal["id"], deal_in(*acme, name="Renamed", stage="qualified", probability=40))
    assert renamed["probability"] == 40
    moved = deals.move(conn, deal["id"], "proposal", 0)["deal"]
    assert moved["probability"] == 50


# Rule 2: close date


@pytest.mark.parametrize("stage", ["won", "lost"])
def test_getting_won_or_lost_sets_the_close_date_to_today(conn, acme, stage):
    deal = deals.create(conn, deal_in(*acme, close_date="2027-03-01"))
    moved = deals.move(conn, deal["id"], stage, 0)["deal"]
    assert moved["close_date"] == TODAY


def test_moving_out_of_won_keeps_the_close_date(conn, acme):
    deal = deals.create(conn, deal_in(*acme))
    deals.move(conn, deal["id"], "won", 0)
    clock.set_clock(datetime(2026, 12, 20, 9, 0))
    reopened = deals.move(conn, deal["id"], "negotiation", 0)["deal"]
    assert reopened["close_date"] == TODAY


# Rule 5: typed values win


def test_a_typed_probability_or_close_date_wins_in_the_same_save(conn, acme):
    deal = deals.create(conn, deal_in(*acme))
    edited = deals.update(
        conn,
        deal["id"],
        deal_in(
            *acme, stage="won", probability=90, probability_typed=True, close_date="2026-12-01", close_date_typed=True
        ),
    )
    assert (edited["probability"], edited["close_date"]) == (90, date(2026, 12, 1))


def test_untyped_values_follow_the_stage(conn, acme):
    deal = deals.create(conn, deal_in(*acme))
    edited = deals.update(conn, deal["id"], deal_in(*acme, stage="won", probability=90, close_date="2026-12-01"))
    assert (edited["probability"], edited["close_date"]) == (100, TODAY)


def test_a_typed_close_date_wins_on_create(conn, acme):
    deal = deals.create(conn, deal_in(*acme, stage="lost", close_date="2026-11-30", close_date_typed=True))
    assert deal["close_date"] == date(2026, 11, 30)


# Rule 3: customer


def test_getting_won_makes_the_main_contact_a_customer_with_one_entry(conn, acme):
    org, jane = acme
    deal = deals.create(conn, deal_in(org, jane, name="Big order"))
    deals.move(conn, deal["id"], "won", 0)
    assert contact_row(conn, jane)["status"] == "customer"
    entries = activity_rows(conn, kind="became_customer")
    assert len(entries) == 1
    assert entries[0]["contact_id"] == jane and entries[0]["deal_id"] is None
    assert "Big order" in entries[0]["description"]
    assert entries[0]["occurred_at"] == NOW

    second = deals.create(conn, deal_in(org, jane, name="Second"))
    deals.move(conn, second["id"], "won", 0)
    assert len(activity_rows(conn, kind="became_customer")) == 1


def test_status_is_never_lowered(conn, acme):
    org, jane = acme
    deal = deals.create(conn, deal_in(org, jane))
    deals.move(conn, deal["id"], "won", 0)
    deals.move(conn, deal["id"], "lost", 0)
    deals.move(conn, deal["id"], "new", 0)
    assert contact_row(conn, jane)["status"] == "customer"


def test_creating_a_deal_at_won_runs_the_same_rules_except_the_move_entry(conn, acme):
    org, jane = acme
    deal = deals.create(conn, deal_in(org, jane, stage="won", close_date="2027-02-01"))
    assert (deal["probability"], deal["close_date"]) == (100, TODAY)
    assert contact_row(conn, jane)["status"] == "customer"
    assert len(activity_rows(conn, kind="became_customer")) == 1
    assert activity_rows(conn, kind="stage_change") == []


# Rule 4: move entries


def test_a_move_adds_an_entry_dated_now_linked_to_the_deal_only(conn, acme):
    deal = deals.create(conn, deal_in(*acme, stage="proposal"))
    assert activity_rows(conn, kind="stage_change") == []
    deals.move(conn, deal["id"], "negotiation", 0)
    entry = activity_rows(conn, kind="stage_change")[0]
    assert entry["description"] == "Moved from Proposal to Negotiation"
    assert (entry["deal_id"], entry["contact_id"]) == (deal["id"], None)
    assert (entry["from_stage"], entry["to_stage"]) == ("proposal", "negotiation")
    assert entry["occurred_at"] == NOW


def test_a_stage_change_in_the_form_adds_the_entry_too(conn, acme):
    deal = deals.create(conn, deal_in(*acme))
    deals.update(conn, deal["id"], deal_in(*acme, stage="qualified"))
    assert activity_rows(conn, kind="stage_change")[0]["description"] == "Moved from New to Qualified"


def test_a_move_within_the_same_column_changes_only_positions(conn, acme):
    first = deals.create(conn, deal_in(*acme, name="First"))
    second = deals.create(conn, deal_in(*acme, name="Second"))
    before = deal_row(conn, first["id"])
    deals.move(conn, first["id"], "new", 0)
    after = deal_row(conn, first["id"])
    assert column(conn, "new") == [first["id"], second["id"]]
    assert {k: v for k, v in after.items() if k != "position"} == {k: v for k, v in before.items() if k != "position"}
    assert activity_rows(conn) == []


# Rule 6: reopening


def test_reopening_a_won_deal_whose_contact_has_moved_clears_the_contact(conn, make, acme):
    org, jane = acme
    other = make.org("Other")
    deal = deals.create(conn, deal_in(org, jane))
    deals.move(conn, deal["id"], "won", 0)
    contacts.update(conn, jane, contacts.ContactIn(name="Jane", email="jane@other.com", organization_id=other))
    assert deal_row(conn, deal["id"])["main_contact_id"] == jane  # a closed deal keeps them
    result = deals.move(conn, deal["id"], "proposal", 0)
    assert result["contact_cleared"] is True
    assert result["deal"]["main_contact_id"] is None
    assert result["deal"]["needs_contact"] is True


def test_reopening_a_won_deal_whose_contact_stayed_keeps_the_contact(conn, acme):
    deal = deals.create(conn, deal_in(*acme))
    deals.move(conn, deal["id"], "won", 0)
    result = deals.move(conn, deal["id"], "negotiation", 0)
    assert result["contact_cleared"] is False
    assert result["deal"]["main_contact_id"] == acme[1]


# Positions


def test_move_puts_the_card_at_the_index_and_renumbers_both_columns(conn, acme):
    news = [deals.create(conn, deal_in(*acme, name=f"N{i}"))["id"] for i in range(3)]
    quals = [deals.create(conn, deal_in(*acme, name=f"Q{i}", stage="qualified"))["id"] for i in range(3)]
    # New deals go on top, so the columns read newest first.
    assert column(conn, "new") == list(reversed(news))
    moving = news[1]
    deals.move(conn, moving, "qualified", 1)
    assert column(conn, "qualified") == [quals[2], moving, quals[1], quals[0]]
    assert column(conn, "new") == [news[2], news[0]]
    for stage in ("new", "qualified"):
        positions = [deal_row(conn, i)["position"] for i in column(conn, stage)]
        assert positions == list(range(len(positions)))


def test_move_within_a_column_to_a_new_place(conn, acme):
    ids = [deals.create(conn, deal_in(*acme, name=f"D{i}"))["id"] for i in range(4)]
    order = column(conn, "new")
    deals.move(conn, order[0], "new", 3)
    assert column(conn, "new") == order[1:] + order[:1]
    assert sorted(ids) == sorted(column(conn, "new"))


def test_a_deal_whose_stage_changes_in_the_form_goes_to_the_top(conn, acme):
    quals = [deals.create(conn, deal_in(*acme, name=f"Q{i}", stage="qualified"))["id"] for i in range(2)]
    deal = deals.create(conn, deal_in(*acme))
    deals.update(conn, deal["id"], deal_in(*acme, stage="qualified"))
    assert column(conn, "qualified")[0] == deal["id"]
    assert set(column(conn, "qualified")[1:]) == set(quals)


def test_a_new_deal_starts_at_new_unless_given_a_stage(conn, acme):
    org, jane = acme
    data = DealIn(name="D", organization_id=org, main_contact_id=jane, value=5, close_date="2027-01-01")
    assert deals.create(conn, data)["stage"] == "new"


# Flags and links


def test_a_flagged_deal_can_still_be_moved_but_not_saved_in_the_form(conn, acme):
    org, jane = acme
    deal = deals.create(conn, deal_in(org, jane))
    contacts.delete(conn, jane)
    moved = deals.move(conn, deal["id"], "qualified", 0)["deal"]
    assert moved["stage"] == "qualified"
    assert moved["needs_contact"] is True
    with pytest.raises(ValidationError):
        DealIn.model_validate(
            {"name": "D", "organization_id": org, "main_contact_id": None, "value": 5, "close_date": "2027-01-01"}
        )


def test_the_main_contact_must_work_at_the_deals_organization_while_open(conn, make, acme):
    org, _ = acme
    other = make.org("Other")
    bob = make.contact(other, name="Bob")
    with pytest.raises(HTTPException) as exc:
        deals.create(conn, deal_in(org, bob))
    assert exc.value.status_code == 422
    assert error_detail(exc)["fields"] == {"main_contact_id": "Pick a contact at this organization"}


def test_a_closed_deal_keeps_a_contact_who_has_moved_when_edited(conn, make, acme):
    org, jane = acme
    deal = deals.create(conn, deal_in(org, jane))
    deals.move(conn, deal["id"], "won", 0)
    contacts.update(conn, jane, contacts.ContactIn(name="Jane", email="j@other.com", organization_id=make.org("Other")))
    edited = deals.update(
        conn, deal["id"], deal_in(org, jane, name="Renamed", stage="won", close_date=TODAY.isoformat())
    )
    assert edited["main_contact_id"] == jane
    assert edited["name"] == "Renamed"


def test_reopening_in_the_form_with_a_moved_contact_asks_for_a_new_one(conn, make, acme):
    org, jane = acme
    deal = deals.create(conn, deal_in(org, jane))
    deals.move(conn, deal["id"], "won", 0)
    contacts.update(conn, jane, contacts.ContactIn(name="Jane", email="j@other.com", organization_id=make.org("Other")))
    with pytest.raises(HTTPException) as exc:
        deals.update(conn, deal["id"], deal_in(org, jane, stage="negotiation"))
    assert error_detail(exc)["fields"] == {"main_contact_id": "Pick a contact at this organization"}


def test_changing_organization_needs_a_contact_at_the_new_one(conn, make, acme):
    org, jane = acme
    other = make.org("Other")
    bob = make.contact(other)
    deal = deals.create(conn, deal_in(org, jane))
    with pytest.raises(HTTPException):
        deals.update(conn, deal["id"], deal_in(other, jane))
    moved = deals.update(conn, deal["id"], deal_in(other, bob))
    assert (moved["organization_id"], moved["main_contact_id"]) == (other, bob)


# Delete


def test_delete_removes_activities_linked_only_to_it_and_keeps_ones_on_a_contact(conn, acme):
    org, jane = acme
    deal = deals.create(conn, deal_in(org, jane))
    deals.move(conn, deal["id"], "qualified", 0)  # a stage change, on the deal only
    shared = activities.log(conn, ActivityCreate(deal_id=deal["id"], kind="call", description="Shared"))["id"]
    assert deals.delete_impact(conn, deal["id"]) == {"activities_deleted": 1, "activities_kept": 1}
    deals.delete(conn, deal["id"])
    assert activity_rows(conn, kind="stage_change") == []
    kept = activity_rows(conn, id=shared)[0]
    assert (kept["deal_id"], kept["contact_id"]) == (None, jane)


# Late, expected and totals


@pytest.mark.parametrize(
    ("stage", "close_date", "late"),
    [
        ("proposal", date(2026, 12, 13), True),
        ("proposal", date(2026, 12, 14), False),
        ("won", date(2026, 12, 1), False),
        ("lost", date(2026, 12, 1), False),
    ],
)
def test_late(stage, close_date, late):
    assert deals.is_late({"stage": stage, "close_date": close_date}, TODAY) is late


def test_late_days_on_a_listed_deal(conn, acme):
    deal = deals.create(conn, deal_in(*acme, close_date="2026-12-05"))
    listed = deals.get(conn, deal["id"])
    assert (listed["late"], listed["late_days"]) == (True, 9)


def test_expected_revenue_and_the_pipelines_totals_round_to_the_dollar(conn, acme):
    deals.create(conn, deal_in(*acme, value=333, stage="qualified"))  # 83.25
    deals.create(conn, deal_in(*acme, value=1001, stage="proposal"))  # 500.5
    deals.create(conn, deal_in(*acme, value=5000, stage="won"))
    assert deals.expected(1001, 50) == 501
    board = deals.pipeline(conn)
    assert board["totals"] == {"count": 2, "value": 1334, "expected": 584}  # 583.75
    by_stage = {c["stage"]: c for c in board["columns"]}
    assert (by_stage["qualified"]["count"], by_stage["qualified"]["value"], by_stage["qualified"]["expected"]) == (
        1,
        333,
        83,
    )
    assert by_stage["won"]["expected"] is None
    assert by_stage["won"]["value"] == 5000


def test_the_list_filters(conn, acme):
    deals.create(conn, deal_in(*acme, name="Open", stage="proposal"))
    deals.create(conn, deal_in(*acme, name="Won", stage="won"))
    assert [d["name"] for d in deals.list_all(conn, state="open")] == ["Open"]
    assert [d["name"] for d in deals.list_all(conn, state="closed")] == ["Won"]
    assert {d["name"] for d in deals.list_all(conn)} == {"Open", "Won"}
    assert [d["name"] for d in deals.list_all(conn, stage="won")] == ["Won"]


def test_times_are_kept(conn, acme):
    deal = deals.create(conn, deal_in(*acme))
    assert deal["created_at"] == deal["updated_at"] == NOW
    later = datetime(2026, 12, 14, 16, 0)
    clock.set_clock(later)
    edited = deals.update(conn, deal["id"], deal_in(*acme, name="New name"))
    assert (edited["created_at"], edited["updated_at"]) == (NOW, later)


# Routes


def test_routes_add_read_edit_move_and_delete(client, conn, acme):
    org, jane = acme
    conn.commit()
    body = {
        "name": "Big order",
        "organization_id": org,
        "main_contact_id": jane,
        "value": 12500,
        "close_date": "2027-01-15",
    }
    created = client.post("/api/deals", json=body)
    assert created.status_code == 201
    deal = created.json()
    assert set(deal) >= {
        "id",
        "name",
        "organization_id",
        "organization_name",
        "main_contact_id",
        "main_contact_name",
        "stage",
        "value",
        "probability",
        "expected",
        "close_date",
        "position",
        "late",
        "late_days",
        "needs_organization",
        "needs_contact",
        "created_at",
        "updated_at",
    }
    assert (deal["stage"], deal["probability"], deal["expected"]) == ("new", 10, 1250)
    assert deal["close_date"] == "2027-01-15"

    assert [d["id"] for d in client.get("/api/deals", params={"state": "open"}).json()] == [deal["id"]]
    assert client.get("/api/deals", params={"state": "closed"}).json() == []
    assert client.get("/api/deals", params={"stage": "new"}).json()[0]["id"] == deal["id"]

    edited = client.put(
        f"/api/deals/{deal['id']}",
        json={**body, "stage": "won", "probability": 10, "probability_typed": False, "close_date_typed": False},
    )
    assert (edited.json()["probability"], edited.json()["close_date"]) == (100, "2026-12-14")

    moved = client.post(f"/api/deals/{deal['id']}/move", json={"stage": "proposal", "index": 0})
    assert moved.status_code == 200
    assert set(moved.json()) == {"deal", "contact_cleared"}
    assert moved.json()["deal"]["stage"] == "proposal"

    timeline = client.get(f"/api/deals/{deal['id']}/timeline").json()
    assert [e["description"] for e in timeline] == ["Moved from Won to Proposal", "Moved from New to Won"]
    assert all(e["auto"] for e in timeline)

    assert client.get(f"/api/deals/{deal['id']}/delete-impact").json() == {
        "activities_deleted": 2,
        "activities_kept": 0,
    }
    assert client.delete(f"/api/deals/{deal['id']}").status_code == 204
    assert client.get(f"/api/deals/{deal['id']}").status_code == 404


def test_the_pipeline_route(client, conn, acme):
    deals.create(conn, deal_in(*acme, name="One", value=1000))
    conn.commit()
    board = client.get("/api/pipeline").json()
    assert [c["stage"] for c in board["columns"]] == ["new", "qualified", "proposal", "negotiation", "won", "lost"]
    assert set(board["columns"][0]) == {"stage", "name", "open", "count", "value", "expected", "cards"}
    assert board["columns"][0]["cards"][0]["name"] == "One"
    assert board["totals"] == {"count": 1, "value": 1000, "expected": 100}


def test_routes_refuse_bad_fields_with_messages(client, conn, acme):
    response = client.post("/api/deals", json={"name": "X", "value": "12.5", "probability": 120})
    assert response.status_code == 422
    assert response.json()["fields"] == {
        "organization_id": "Pick an organization",
        "main_contact_id": "Pick a main contact",
        "value": "Enter a whole number of dollars, such as 12500",
        "probability": "Enter a whole percentage from 0 to 100",
        "close_date": "Enter a close date",
    }
    bad_move = client.post("/api/deals/1/move", json={"stage": "nowhere", "index": 0})
    assert bad_move.status_code == 422
