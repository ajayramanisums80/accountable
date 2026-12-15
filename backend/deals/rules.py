"""Deals: places on the board and the stage rules (spec 1.3, rules 1 to 6).

Every stage change goes through apply_stage(): adding a deal, editing its stage
in the form, moving it on the board, and the sample data.
"""

import sqlalchemy as sa
from sqlalchemy.engine import Connection

from backend import activities, clock, db
from backend.deals.fields import CLOSED_STAGES, OPEN_STAGES, USUAL_PROBABILITY

d = db.deals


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
    changes["probability"] = (
        typed["probability"] if typed.get("probability") is not None else USUAL_PROBABILITY[new_stage]
    )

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
