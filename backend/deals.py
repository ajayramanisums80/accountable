"""Deals: their fields, the stage rules, the board and routes.

The stage rules (spec 1.3, rules 1 to 6) run in apply_stage(), which every
stage change goes through: adding a deal, editing its stage in the form,
moving it on the board, and the sample data.
"""

from datetime import date
from typing import Annotated, Any

import sqlalchemy as sa
from fastapi import APIRouter, Response
from pydantic import BaseModel, BeforeValidator, ConfigDict
from sqlalchemy.engine import Connection

from backend import activities, clock, db
from backend.validation import (
    field_error,
    not_found,
    optional_whole_number,
    required_date,
    required_id,
    required_text,
    whole_number,
)

d = db.deals

STAGES = db.STAGES
STAGE_KEYS = db.STAGE_KEYS
USUAL_PROBABILITY = db.USUAL_PROBABILITY
OPEN_STAGES = db.OPEN_STAGES
CLOSED_STAGES = db.CLOSED_STAGES


def _check_stage(value: Any) -> str:
    if value in (None, ""):
        return "new"
    if value not in STAGE_KEYS:
        raise ValueError("Pick a stage")
    return value


class DealIn(BaseModel):
    model_config = ConfigDict(validate_default=True)

    name: required_text("Enter a name") = None  # type: ignore[valid-type]
    organization_id: required_id("Pick an organization") = None  # type: ignore[valid-type]
    main_contact_id: required_id("Pick a main contact") = None  # type: ignore[valid-type]
    stage: Annotated[str, BeforeValidator(_check_stage)] = None  # type: ignore[assignment]
    value: whole_number("Enter a whole number of dollars, such as 12500") = None  # type: ignore[valid-type]
    probability: optional_whole_number("Enter a whole percentage from 0 to 100", 0, 100) = None  # type: ignore[valid-type]
    close_date: required_date("Enter a close date") = None  # type: ignore[valid-type]
    # Whether the user typed the field after picking the stage, so it wins over rules 1 and 2.
    probability_typed: bool = False
    close_date_typed: bool = False


class MoveIn(BaseModel):
    stage: Annotated[str, BeforeValidator(_check_stage)]
    index: int = 0


# Figures


def is_late(deal: dict, today: date | None = None) -> bool:
    """An open deal is late when its close date is before today."""
    return deal["stage"] in OPEN_STAGES and deal["close_date"] < (today or clock.today())


def expected(value: int, probability: int) -> int:
    """Value times probability, rounded to the dollar."""
    return round_dollars(value * probability)


def round_dollars(value_times_percent: int) -> int:
    """Turn a sum of value times percent into dollars, rounding halves up."""
    return (value_times_percent + 50) // 100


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
    open_cards = [x for col in columns if col["open"] for x in col["cards"]]
    return {
        "columns": columns,
        "totals": {
            "count": len(open_cards),
            "value": sum(x["value"] for x in open_cards),
            "expected": round_dollars(sum(x["value"] * x["probability"] for x in open_cards)),
        },
    }


# Positions


def _column_ids(conn: Connection, stage: str, exclude: int | None = None) -> list[int]:
    query = sa.select(d.c.id).where(d.c.stage == stage).order_by(d.c.position, d.c.id)
    return [i for i in conn.execute(query).scalars() if i != exclude]


def _renumber(conn: Connection, ids: list[int]) -> None:
    for position, deal_id in enumerate(ids):
        conn.execute(sa.update(d).where(d.c.id == deal_id).values(position=position))


def _place(conn: Connection, deal_id: int, stage: str, index: int, old_stage: str | None = None) -> None:
    """Put the deal at `index` in its stage's column, and renumber the columns it touches."""
    ids = _column_ids(conn, stage, exclude=deal_id)
    index = max(0, min(index, len(ids)))
    ids.insert(index, deal_id)
    _renumber(conn, ids)
    if old_stage is not None and old_stage != stage:
        _renumber(conn, _column_ids(conn, old_stage))


# The stage rules


def apply_stage(conn: Connection, deal: dict, new_stage: str, typed: dict | None = None, is_new: bool = False) -> dict:
    """Run the stage rules for a deal getting `new_stage`, and save the result.

    `deal` is the deal as it is saved now. `typed` holds a probability or close
    date the user typed after picking the stage (rule 5), which win over rules
    1 and 2. Returns the changes made, with "contact_cleared" when rule 6 ran.
    """
    typed = typed or {}
    old_stage = deal["stage"]
    now = clock.now()
    changes: dict = {"stage": new_stage, "updated_at": now}

    # Rule 1: the stage's usual probability, unless one was typed.
    changes["probability"] = typed["probability"] if typed.get("probability") is not None else USUAL_PROBABILITY[new_stage]

    # Rule 2: getting Won or Lost sets the close date to today, unless one was typed.
    if typed.get("close_date") is not None:
        changes["close_date"] = typed["close_date"]
    elif new_stage in CLOSED_STAGES:
        changes["close_date"] = clock.today()

    # Rule 6: reopening a closed deal whose contact has moved clears the contact.
    contact_id = deal["main_contact_id"]
    contact_cleared = False
    if not is_new and old_stage in CLOSED_STAGES and new_stage in OPEN_STAGES and contact_id is not None:
        contact_org = conn.execute(
            sa.select(db.contacts.c.organization_id).where(db.contacts.c.id == contact_id)
        ).scalar()
        if contact_org is None or contact_org != deal["organization_id"]:
            changes["main_contact_id"] = None
            contact_id = None
            contact_cleared = True

    conn.execute(sa.update(d).where(d.c.id == deal["id"]).values(**changes))

    # Rule 3: getting Won makes the main contact a customer, once.
    if new_stage == "won" and contact_id is not None:
        status = conn.execute(sa.select(db.contacts.c.status).where(db.contacts.c.id == contact_id)).scalar()
        if status != "customer":
            conn.execute(
                sa.update(db.contacts).where(db.contacts.c.id == contact_id).values(status="customer", updated_at=now)
            )
            activities.add_entry(
                conn, "became_customer", f"Became a customer when {deal['name']} was won", contact_id=contact_id
            )

    # Rule 4: a move of an existing deal is logged on its timeline.
    if not is_new and old_stage != new_stage:
        activities.add_entry(
            conn,
            "stage_change",
            f"Moved from {db.STAGE_NAMES[old_stage]} to {db.STAGE_NAMES[new_stage]}",
            deal_id=deal["id"],
            from_stage=old_stage,
            to_stage=new_stage,
        )

    return {**changes, "contact_cleared": contact_cleared}


# Create, edit, move and delete


def _check_links(conn: Connection, data: DealIn, contact_must_match: bool) -> None:
    if conn.execute(sa.select(db.organizations.c.id).where(db.organizations.c.id == data.organization_id)).first() is None:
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
        sa.insert(d).values(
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
    )
    deal_id = result.inserted_primary_key[0]
    _place(conn, deal_id, data.stage, 0)
    deal = db.row_dict(conn.execute(sa.select(d).where(d.c.id == deal_id)).first())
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


router = APIRouter(prefix="/api", tags=["deals"])


@router.get("/deals")
def list_route(stage: str | None = None, state: str = "all") -> list[dict]:
    with db.transaction() as conn:
        return list_all(conn, stage, state)


@router.post("/deals", status_code=201)
def create_route(data: DealIn) -> dict:
    with db.transaction() as conn:
        return create(conn, data)


@router.get("/deals/{deal_id}")
def get_route(deal_id: int) -> dict:
    with db.transaction() as conn:
        return get(conn, deal_id)


@router.put("/deals/{deal_id}")
def update_route(deal_id: int, data: DealIn) -> dict:
    with db.transaction() as conn:
        return update(conn, deal_id, data)


@router.post("/deals/{deal_id}/move")
def move_route(deal_id: int, data: MoveIn) -> dict:
    with db.transaction() as conn:
        return move(conn, deal_id, data.stage, data.index)


@router.get("/deals/{deal_id}/delete-impact")
def delete_impact_route(deal_id: int) -> dict:
    with db.transaction() as conn:
        return delete_impact(conn, deal_id)


@router.delete("/deals/{deal_id}", status_code=204)
def delete_route(deal_id: int) -> Response:
    with db.transaction() as conn:
        delete(conn, deal_id)
    return Response(status_code=204)


@router.get("/pipeline")
def pipeline_route() -> dict:
    with db.transaction() as conn:
        return pipeline(conn)
