"""Activities: the timeline, follow-ups and last activity.

The other features call this module to write the app's own entries and to
read last activity. It imports no other feature: it reads their tables
through db.py.
"""

from datetime import date, datetime, timedelta
from typing import Annotated, Any

import sqlalchemy as sa
from fastapi import APIRouter, Response
from pydantic import BaseModel, BeforeValidator, ConfigDict, field_validator, model_validator
from sqlalchemy.engine import Connection

from backend import clock, db
from backend.validation import OptionalDate, OptionalId, field_error, forbidden, not_found, required_text

LOGGED_KINDS = ("note", "call", "email")
AUTO_KINDS = ("stage_change", "became_customer")
FOLLOW_UP_DAYS = 7

a = db.activities


def _check_kind(value: Any) -> str:
    if value not in LOGGED_KINDS:
        raise ValueError("Pick Note, Call or Email")
    return value


def _check_occurred_at(value: Any) -> Any:
    if value in (None, ""):
        return None
    return value


class ActivityIn(BaseModel):
    """The fields of a logged activity that can be set and edited."""

    model_config = ConfigDict(validate_default=True)

    kind: Annotated[str, BeforeValidator(_check_kind)] = None  # type: ignore[assignment]
    description: required_text("Enter a description") = None  # type: ignore[valid-type]
    occurred_at: Annotated[datetime | None, BeforeValidator(_check_occurred_at)] = None
    follow_up_date: OptionalDate = None
    done: bool = False

    @field_validator("occurred_at")
    @classmethod
    def _not_later_than_now(cls, value: datetime | None) -> datetime | None:
        # Empty stays empty here: a new activity then starts as now
        # (ActivityCreate), and an edit keeps the saved time.
        if value is None:
            return None
        if value.tzinfo is not None:
            value = value.astimezone().replace(tzinfo=None)
        value = value.replace(microsecond=0)
        if value > clock.now():
            raise ValueError("When it happened can't be later than now")
        return value


class ActivityCreate(ActivityIn):
    """A new activity, logged on a contact or a deal. When it happened starts as now."""

    contact_id: OptionalId = None
    deal_id: OptionalId = None

    @model_validator(mode="after")
    def _starts_as_now(self) -> "ActivityCreate":
        if self.occurred_at is None:
            self.occurred_at = clock.now()
        return self


class DoneIn(BaseModel):
    done: bool


# Reading


def _entries_query():
    contact = db.contacts.alias("c")
    deal = db.deals.alias("d")
    return sa.select(
        a,
        contact.c.name.label("contact_name"),
        deal.c.name.label("deal_name"),
    ).select_from(
        a.outerjoin(contact, a.c.contact_id == contact.c.id).outerjoin(deal, a.c.deal_id == deal.c.id)
    )


def _entry(row: sa.Row) -> dict:
    entry = dict(row._mapping)
    entry["auto"] = entry["kind"] in AUTO_KINDS
    return entry


def _newest_first(query):
    return query.order_by(a.c.occurred_at.desc(), a.c.id.desc())


def get(conn: Connection, activity_id: int) -> dict:
    row = conn.execute(_entries_query().where(a.c.id == activity_id)).first()
    if row is None:
        raise not_found("activity")
    return _entry(row)


def timeline_for_contact(conn: Connection, contact_id: int) -> list[dict]:
    rows = conn.execute(_newest_first(_entries_query().where(a.c.contact_id == contact_id)))
    return [_entry(r) for r in rows]


def timeline_for_deal(conn: Connection, deal_id: int) -> list[dict]:
    rows = conn.execute(_newest_first(_entries_query().where(a.c.deal_id == deal_id)))
    return [_entry(r) for r in rows]


def timeline_for_organization(conn: Connection, organization_id: int) -> list[dict]:
    """Every activity on the organization's current contacts or its deals, once each."""
    its_contacts = sa.select(db.contacts.c.id).where(db.contacts.c.organization_id == organization_id)
    its_deals = sa.select(db.deals.c.id).where(db.deals.c.organization_id == organization_id)
    query = _entries_query().where(sa.or_(a.c.contact_id.in_(its_contacts), a.c.deal_id.in_(its_deals)))
    return [_entry(r) for r in conn.execute(_newest_first(query))]


def recent(conn: Connection, limit: int = 10) -> list[dict]:
    return [_entry(r) for r in conn.execute(_newest_first(_entries_query()).limit(limit))]


def follow_ups(conn: Connection, today: date | None = None) -> dict:
    """Open follow-ups: overdue ones oldest first, then those due in the next 7 days, soonest first."""
    today = today or clock.today()
    query = (
        _entries_query()
        .where(
            a.c.kind.in_(LOGGED_KINDS),
            a.c.follow_up_date.is_not(None),
            a.c.done.is_(False),
            a.c.follow_up_date <= today + timedelta(days=FOLLOW_UP_DAYS),
        )
        .order_by(a.c.follow_up_date, a.c.occurred_at, a.c.id)
    )
    entries = [_entry(r) for r in conn.execute(query)]
    return {
        "overdue": [e for e in entries if e["follow_up_date"] < today],
        "due_soon": [e for e in entries if e["follow_up_date"] >= today],
    }


def last_activity_for_contacts(conn: Connection) -> dict[int, datetime]:
    """Each contact's latest "when it happened", for contacts with any activity."""
    query = (
        sa.select(a.c.contact_id, sa.func.max(a.c.occurred_at))
        .where(a.c.contact_id.is_not(None))
        .group_by(a.c.contact_id)
    )
    return {contact_id: latest for contact_id, latest in conn.execute(query)}


def last_activity_for_organizations(conn: Connection) -> dict[int, datetime]:
    """Each organization's latest activity on its current contacts or its deals."""
    contact_org = dict(conn.execute(sa.select(db.contacts.c.id, db.contacts.c.organization_id)).all())
    deal_org = dict(conn.execute(sa.select(db.deals.c.id, db.deals.c.organization_id)).all())
    latest: dict[int, datetime] = {}
    for contact_id, deal_id, occurred_at in conn.execute(sa.select(a.c.contact_id, a.c.deal_id, a.c.occurred_at)):
        for org_id in {contact_org.get(contact_id), deal_org.get(deal_id)} - {None}:
            if org_id not in latest or occurred_at > latest[org_id]:
                latest[org_id] = occurred_at
    return latest


# Writing


def add_entry(
    conn: Connection,
    kind: str,
    description: str,
    *,
    contact_id: int | None = None,
    deal_id: int | None = None,
    from_stage: str | None = None,
    to_stage: str | None = None,
) -> int:
    """Write one of the app's own entries, dated now."""
    if kind not in AUTO_KINDS:
        raise ValueError(f"{kind} isn't one of the app's own entries")
    now = clock.now()
    result = conn.execute(
        sa.insert(a).values(
            kind=kind,
            description=description,
            occurred_at=now,
            done=False,
            contact_id=contact_id,
            deal_id=deal_id,
            from_stage=from_stage,
            to_stage=to_stage,
            created_at=now,
            updated_at=now,
        )
    )
    return result.inserted_primary_key[0]


def log(conn: Connection, data: ActivityCreate) -> dict:
    """Log an activity. A deal gives the deal and its current main contact; a contact gives the contact only."""
    if data.deal_id is not None:
        deal = conn.execute(sa.select(db.deals.c.id, db.deals.c.main_contact_id).where(db.deals.c.id == data.deal_id)).first()
        if deal is None:
            raise field_error("about", "Pick a contact or deal")
        contact_id, deal_id = deal.main_contact_id, deal.id
    elif data.contact_id is not None:
        exists = conn.execute(sa.select(db.contacts.c.id).where(db.contacts.c.id == data.contact_id)).first()
        if exists is None:
            raise field_error("about", "Pick a contact or deal")
        contact_id, deal_id = data.contact_id, None
    else:
        raise field_error("about", "Pick a contact or deal")

    now = clock.now()
    result = conn.execute(
        sa.insert(a).values(
            kind=data.kind,
            description=data.description,
            occurred_at=data.occurred_at,
            follow_up_date=data.follow_up_date,
            done=bool(data.done and data.follow_up_date),
            contact_id=contact_id,
            deal_id=deal_id,
            created_at=now,
            updated_at=now,
        )
    )
    return get(conn, result.inserted_primary_key[0])


def _logged(conn: Connection, activity_id: int, action: str) -> sa.Row:
    row = conn.execute(sa.select(a.c.id, a.c.kind).where(a.c.id == activity_id)).first()
    if row is None:
        raise not_found("activity")
    if row.kind in AUTO_KINDS:
        raise forbidden(f"Entries added by the app can't be {action}.", {"id": activity_id})
    return row


def edit(conn: Connection, activity_id: int, data: ActivityIn) -> dict:
    """Edit a logged activity. Its links can't change.

    When it happened keeps its saved value when the request leaves it out or
    sends it empty. The follow-up date and done keep theirs when left out;
    sending the follow-up date empty clears it, and done with it.
    """
    _logged(conn, activity_id, "edited")
    saved = conn.execute(sa.select(a.c.occurred_at, a.c.follow_up_date, a.c.done).where(a.c.id == activity_id)).one()
    sent = data.model_fields_set
    occurred_at = data.occurred_at if data.occurred_at is not None else saved.occurred_at
    follow_up_date = data.follow_up_date if "follow_up_date" in sent else saved.follow_up_date
    done = data.done if "done" in sent else saved.done
    conn.execute(
        sa.update(a)
        .where(a.c.id == activity_id)
        .values(
            kind=data.kind,
            description=data.description,
            occurred_at=occurred_at,
            follow_up_date=follow_up_date,
            done=bool(done and follow_up_date),
            updated_at=clock.now(),
        )
    )
    return get(conn, activity_id)


def delete(conn: Connection, activity_id: int) -> None:
    _logged(conn, activity_id, "deleted")
    conn.execute(sa.delete(a).where(a.c.id == activity_id))


def set_done(conn: Connection, activity_id: int, done: bool) -> dict:
    _logged(conn, activity_id, "changed")
    conn.execute(sa.update(a).where(a.c.id == activity_id).values(done=done, updated_at=clock.now()))
    return get(conn, activity_id)


# Routes

router = APIRouter(prefix="/api", tags=["activities"])


def _require(conn: Connection, table: sa.Table, record_id: int, what: str) -> None:
    if conn.execute(sa.select(table.c.id).where(table.c.id == record_id)).first() is None:
        raise not_found(what)


@router.post("/activities", status_code=201)
def create_route(data: ActivityCreate) -> dict:
    with db.transaction() as conn:
        return log(conn, data)


@router.put("/activities/{activity_id}")
def edit_route(activity_id: int, data: ActivityIn) -> dict:
    with db.transaction() as conn:
        return edit(conn, activity_id, data)


@router.delete("/activities/{activity_id}", status_code=204)
def delete_route(activity_id: int) -> Response:
    with db.transaction() as conn:
        delete(conn, activity_id)
    return Response(status_code=204)


@router.patch("/activities/{activity_id}/done")
def done_route(activity_id: int, data: DoneIn) -> dict:
    with db.transaction() as conn:
        return set_done(conn, activity_id, data.done)


@router.get("/contacts/{contact_id}/timeline")
def contact_timeline_route(contact_id: int) -> list[dict]:
    with db.transaction() as conn:
        _require(conn, db.contacts, contact_id, "contact")
        return timeline_for_contact(conn, contact_id)


@router.get("/deals/{deal_id}/timeline")
def deal_timeline_route(deal_id: int) -> list[dict]:
    with db.transaction() as conn:
        _require(conn, db.deals, deal_id, "deal")
        return timeline_for_deal(conn, deal_id)


@router.get("/organizations/{organization_id}/timeline")
def organization_timeline_route(organization_id: int) -> list[dict]:
    with db.transaction() as conn:
        _require(conn, db.organizations, organization_id, "organization")
        return timeline_for_organization(conn, organization_id)
