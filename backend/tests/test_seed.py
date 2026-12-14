import threading
import time
from datetime import timedelta

import pytest
import sqlalchemy as sa

from backend import db, deals, seed

from .conftest import NOW, TODAY


def rows(conn, table) -> list[dict]:
    return [dict(r._mapping) for r in conn.execute(sa.select(table).order_by(table.c.id))]


@pytest.fixture
def seeded(conn):
    seed.seed(conn)
    return {
        "organizations": rows(conn, db.organizations),
        "contacts": rows(conn, db.contacts),
        "deals": rows(conn, db.deals),
        "activities": rows(conn, db.activities),
    }


def logged(seeded):
    return [a for a in seeded["activities"] if a["kind"] in ("note", "call", "email")]


def test_sizes_are_within_about(seeded):
    assert 13 <= len(seeded["organizations"]) <= 17
    assert 36 <= len(seeded["contacts"]) <= 44
    assert 36 <= len(seeded["deals"]) <= 44
    assert 90 <= len(logged(seeded)) <= 110


def test_every_kind_of_logged_activity_is_present(seeded):
    assert {a["kind"] for a in logged(seeded)} == {"note", "call", "email"}


def test_at_least_six_industries_and_every_organization_has_a_website(seeded):
    assert len({o["industry"] for o in seeded["organizations"]}) >= 6
    assert all(o["website"] for o in seeded["organizations"])


def test_every_status_and_stage_is_present(seeded):
    assert {c["status"] for c in seeded["contacts"]} == {"lead", "qualified", "customer"}
    assert {d["stage"] for d in seeded["deals"]} == set(deals.STAGE_KEYS)


def test_closed_deals_spread_over_the_past_12_months_and_open_deals_close_ahead(seeded):
    year_ago = TODAY - timedelta(days=334)
    won = [d for d in seeded["deals"] if d["stage"] == "won"]
    lost = [d for d in seeded["deals"] if d["stage"] == "lost"]
    assert won and lost
    assert all(year_ago <= d["close_date"] <= TODAY for d in won + lost)
    assert len({d["close_date"].month for d in won}) >= 8
    open_deals = [d for d in seeded["deals"] if d["stage"] in deals.OPEN_STAGES]
    ahead = [d for d in open_deals if d["close_date"] >= TODAY]
    assert len(ahead) >= len(open_deals) - 4
    late = [d for d in open_deals if d["close_date"] < TODAY]
    assert 3 <= len(late) <= 4


def test_follow_ups_are_overdue_due_soon_and_done(seeded):
    with_dates = [a for a in logged(seeded) if a["follow_up_date"]]
    overdue = [a for a in with_dates if not a["done"] and a["follow_up_date"] < TODAY]
    soon = [a for a in with_dates if not a["done"] and TODAY <= a["follow_up_date"] <= TODAY + timedelta(days=7)]
    done = [a for a in with_dates if a["done"]]
    # 3 overdue and 4 in the next 7 days, as in the chosen mockup.
    assert len(overdue) == 3
    assert len(soon) == 4
    assert len(done) >= 3


def test_every_contact_belongs_to_an_organization(seeded):
    assert all(c["organization_id"] for c in seeded["contacts"])


def test_every_deal_has_an_organization_and_its_main_contact_works_there(seeded):
    contact_org = {c["id"]: c["organization_id"] for c in seeded["contacts"]}
    for deal in seeded["deals"]:
        assert deal["organization_id"] is not None
        assert deal["main_contact_id"] is not None
        assert contact_org[deal["main_contact_id"]] == deal["organization_id"]


def test_won_deals_contacts_are_customers_with_an_entry_dated_at_the_win(seeded):
    status = {c["id"]: c["status"] for c in seeded["contacts"]}
    customer_entries = {a["contact_id"]: a for a in seeded["activities"] if a["kind"] == "became_customer"}
    first_win: dict[int, object] = {}
    for deal in sorted((d for d in seeded["deals"] if d["stage"] == "won"), key=lambda d: d["close_date"]):
        first_win.setdefault(deal["main_contact_id"], deal["close_date"])
    for contact_id, won_on in first_win.items():
        assert status[contact_id] == "customer"
        assert customer_entries[contact_id]["occurred_at"].date() == won_on
    assert set(customer_entries) == set(first_win)


def test_probabilities_match_stages(seeded):
    for deal in seeded["deals"]:
        assert deal["probability"] == deals.USUAL_PROBABILITY[deal["stage"]]


def test_closed_deals_close_dates_match_their_last_move(seeded):
    moves = [a for a in seeded["activities"] if a["kind"] == "stage_change"]
    for deal in seeded["deals"]:
        if deal["stage"] not in deals.CLOSED_STAGES:
            continue
        last = max((m for m in moves if m["deal_id"] == deal["id"]), key=lambda m: (m["occurred_at"], m["id"]))
        assert last["to_stage"] == deal["stage"]
        assert last["occurred_at"].date() == deal["close_date"]


def test_every_lost_deal_has_a_move_to_lost_from_a_real_stage(seeded):
    moves = [a for a in seeded["activities"] if a["kind"] == "stage_change"]
    for deal in (d for d in seeded["deals"] if d["stage"] == "lost"):
        to_lost = [m for m in moves if m["deal_id"] == deal["id"] and m["to_stage"] == "lost"]
        assert to_lost
        assert to_lost[-1]["from_stage"] in deals.OPEN_STAGES


def test_every_advanced_deal_has_stage_entries(seeded):
    moved = {a["deal_id"] for a in seeded["activities"] if a["kind"] == "stage_change"}
    for deal in seeded["deals"]:
        if deal["stage"] != "new":
            assert deal["id"] in moved


def test_nothing_is_later_than_now(seeded):
    for activity in seeded["activities"]:
        assert activity["occurred_at"] <= NOW
    for table in ("organizations", "contacts", "deals", "activities"):
        for record in seeded[table]:
            assert record["created_at"] <= NOW
            assert record["updated_at"] <= NOW


def test_nothing_is_flagged(seeded):
    assert all(c["organization_id"] for c in seeded["contacts"])
    assert all(d["organization_id"] and d["main_contact_id"] for d in seeded["deals"])


def test_positions_are_numbered_without_gaps(seeded):
    for stage in deals.STAGE_KEYS:
        positions = sorted(d["position"] for d in seeded["deals"] if d["stage"] == stage)
        assert positions == list(range(len(positions)))


def test_seeding_twice_gives_the_same_records(conn, seeded):
    seed.seed(conn)
    again = {
        "organizations": rows(conn, db.organizations),
        "contacts": rows(conn, db.contacts),
        "deals": rows(conn, db.deals),
        "activities": rows(conn, db.activities),
    }

    def without_ids(records):
        return [{k: v for k, v in r.items() if not k.endswith("id")} for r in records]

    for table in again:
        assert without_ids(again[table]) == without_ids(seeded[table])


def test_seed_main_replaces_the_data_while_another_connection_is_writing(db_path, monkeypatch, capsys):
    """npm run seed while the app is in the middle of a write waits, then succeeds."""
    monkeypatch.setenv("ACCOUNTABLE_DB", str(db_path))
    other = db.make_engine(db_path)
    with other.begin() as conn:
        conn.execute(
            sa.insert(db.organizations).values(name="Busy Co", created_at=NOW, updated_at=NOW)
        )
    released = threading.Event()

    def hold_write_lock():
        with other.begin() as conn:
            conn.execute(sa.update(db.organizations).values(notes="held"))
            time.sleep(1.0)
        released.set()

    holder = threading.Thread(target=hold_write_lock)
    holder.start()
    time.sleep(0.2)
    seed.main()
    holder.join()
    assert released.is_set()
    assert "back to the sample data" in capsys.readouterr().out

    db.init(db_path)
    with db.engine().connect() as conn:
        names = conn.execute(sa.select(db.organizations.c.name)).scalars().all()
    assert "Busy Co" not in names
    assert len(names) == 15
    other.dispose()


def test_open_columns_start_with_the_biggest_deal_on_top(conn, seeded):
    columns = {c["stage"]: c["cards"] for c in deals.pipeline(conn)["columns"]}
    for stage in db.OPEN_STAGES:
        values = [card["value"] for card in columns[stage]]
        assert values == sorted(values, reverse=True), stage
