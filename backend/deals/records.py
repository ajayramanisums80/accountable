"""Deals: reading them with their figures, the board, and adding, editing, moving and deleting."""

from datetime import date

import sqlalchemy as sa
from sqlalchemy.engine import Connection

from backend import clock, db
from backend.deals.fields import (
    CLOSED_STAGES,
    OPEN_STAGES,
    STAGES,
    USUAL_PROBABILITY,
    DealIn,
    expected,
    is_late,
    round_dollars,
)
from backend.deals.rules import _column_ids, _place, _renumber, apply_stage
from backend.validation import field_error, not_found

d = db.deals


# Reading


def _query():
    c, o = db.contacts, db.organizations
    return sa.select(
        d,
        o.c.name.label("organization_name"),
        c.c.name.label("main_contact_name"),
    ).select_from(d.outerjoin(o, d.c.organization_id == o.c.id).outerjoin(c, d.c.main_contact_id == c.c.id))


def _out(row: sa.Row, today: date) -> dict:
    deal = dict(row._mapping)
    late = is_late(deal, today)
    deal["expected"] = expected(deal["value"], deal["probability"]) if deal["stage"] in OPEN_STAGES else 0
    deal["late"] = late
    deal["late_days"] = (today - deal["close_date"]).days if late else 0
    deal["needs_organization"] = deal["organization_id"] is None
    deal["needs_contact"] = deal["main_contact_id"] is None
    return deal


def get(conn: Connection, deal_id: int) -> dict:
    row = conn.execute(_query().where(d.c.id == deal_id)).first()
    if row is None:
        raise not_found("deal")
    return _out(row, clock.today())


def list_all(conn: Connection, stage: str | None = None, state: str = "all") -> list[dict]:
    query = _query()
    if stage:
        query = query.where(d.c.stage == stage)
    if state == "open":
        query = query.where(d.c.stage.in_(OPEN_STAGES))
    elif state == "closed":
        query = query.where(d.c.stage.in_(CLOSED_STAGES))
    today = clock.today()
    return [_out(r, today) for r in conn.execute(query.order_by(d.c.close_date, d.c.id))]


def pipeline(conn: Connection) -> dict:
    """The board: one column per stage, cards in position order, and the totals."""
    today = clock.today()
    rows = conn.execute(_query().order_by(d.c.position, d.c.id)).all()
    columns = []
    open_cards: list[dict] = []
    for stage in STAGES:
        cards = [_out(r, today) for r in rows if r.stage == stage["key"]]
        is_open = stage["open"]
        columns.append(
            {
                "stage": stage["key"],
                "name": stage["name"],
                "open": is_open,
                "count": len(cards),
                "value": sum(x["value"] for x in cards),
                "expected": round_dollars(sum(x["value"] * x["probability"] for x in cards)) if is_open else None,
                "cards": cards,
            }
        )
        if is_open:
            open_cards.extend(cards)
    return {
        "columns": columns,
        "totals": {
            "count": len(open_cards),
            "value": sum(x["value"] for x in open_cards),
            "expected": round_dollars(sum(x["value"] * x["probability"] for x in open_cards)),
        },
    }


# Create, edit, move and delete


def _check_links(conn: Connection, data: DealIn, contact_must_match: bool) -> None:
    if (
        conn.execute(sa.select(db.organizations.c.id).where(db.organizations.c.id == data.organization_id)).first()
        is None
    ):
        raise field_error("organization_id", "Pick an organization")
    contact_org = conn.execute(
        sa.select(db.contacts.c.id, db.contacts.c.organization_id).where(db.contacts.c.id == data.main_contact_id)
    ).first()
    if contact_org is None:
        raise field_error("main_contact_id", "Pick a main contact")
    if contact_must_match and contact_org.organization_id != data.organization_id:
        raise field_error("main_contact_id", "Pick a contact at this organization")


def _typed(data: DealIn) -> dict:
    typed = {}
    if data.probability_typed and data.probability is not None:
        typed["probability"] = data.probability
    if data.close_date_typed:
        typed["close_date"] = data.close_date
    return typed


def create(conn: Connection, data: DealIn) -> dict:
    """Add a deal at the top of its column, with the stage rules for a new deal."""
    _check_links(conn, data, contact_must_match=True)
    now = clock.now()
    result = conn.execute(
        sa.insert(d)
        .values(
            name=data.name,
            organization_id=data.organization_id,
            main_contact_id=data.main_contact_id,
            stage=data.stage,
            value=data.value,
            probability=USUAL_PROBABILITY[data.stage],
            close_date=data.close_date,
            position=0,
            created_at=now,
            updated_at=now,
        )
        .returning(d.c.id)
    )
    deal_id = result.scalar_one()
    _place(conn, deal_id, data.stage, 0)
    deal = dict(conn.execute(sa.select(d).where(d.c.id == deal_id)).mappings().one())
    apply_stage(conn, deal, data.stage, _typed(data), is_new=True)
    return get(conn, deal_id)


def update(conn: Connection, deal_id: int, data: DealIn) -> dict:
    """Edit a deal. A stage change runs the stage rules and puts it at the top of its new column."""
    existing = db.row_dict(conn.execute(sa.select(d).where(d.c.id == deal_id)).first())
    if existing is None:
        raise not_found("deal")
    contact_must_match = (
        data.stage in OPEN_STAGES
        or data.main_contact_id != existing["main_contact_id"]
        or data.organization_id != existing["organization_id"]
    )
    _check_links(conn, data, contact_must_match)

    stage_changed = data.stage != existing["stage"]
    values = {
        "name": data.name,
        "organization_id": data.organization_id,
        "main_contact_id": data.main_contact_id,
        "value": data.value,
        "close_date": data.close_date,
        "updated_at": clock.now(),
    }
    if not stage_changed:
        values["probability"] = data.probability if data.probability is not None else existing["probability"]
    conn.execute(sa.update(d).where(d.c.id == deal_id).values(**values))

    if stage_changed:
        deal = {**existing, **values}
        apply_stage(conn, deal, data.stage, _typed(data), is_new=False)
        _place(conn, deal_id, data.stage, 0, old_stage=existing["stage"])
    return get(conn, deal_id)


def move(conn: Connection, deal_id: int, stage: str, index: int) -> dict:
    """Move a card on the board: to another column, or to a new place in its own."""
    existing = db.row_dict(conn.execute(sa.select(d).where(d.c.id == deal_id)).first())
    if existing is None:
        raise not_found("deal")
    contact_cleared = False
    if stage != existing["stage"]:
        contact_cleared = apply_stage(conn, existing, stage, None, is_new=False)["contact_cleared"]
    _place(conn, deal_id, stage, index, old_stage=existing["stage"])
    return {"deal": get(conn, deal_id), "contact_cleared": contact_cleared}


def delete_impact(conn: Connection, deal_id: int) -> dict:
    get(conn, deal_id)
    a = db.activities

    def count(*where) -> int:
        return conn.execute(sa.select(sa.func.count()).select_from(a).where(*where)).scalar_one()

    return {
        "activities_deleted": count(a.c.deal_id == deal_id, a.c.contact_id.is_(None)),
        "activities_kept": count(a.c.deal_id == deal_id, a.c.contact_id.is_not(None)),
    }


def delete(conn: Connection, deal_id: int) -> None:
    """Delete it and its activities, except ones also on a contact, which stay there."""
    deal = get(conn, deal_id)
    a = db.activities
    conn.execute(sa.delete(a).where(a.c.deal_id == deal_id, a.c.contact_id.is_(None)))
    conn.execute(sa.update(a).where(a.c.deal_id == deal_id).values(deal_id=None, updated_at=clock.now()))
    conn.execute(sa.delete(d).where(d.c.id == deal_id))
    _renumber(conn, _column_ids(conn, deal["stage"]))
