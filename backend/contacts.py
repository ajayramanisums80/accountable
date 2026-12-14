"""Contacts: their fields, the duplicate email and move checks, delete rules and routes."""

from typing import Annotated, Any

import sqlalchemy as sa
from email_validator import EmailNotValidError, validate_email
from fastapi import APIRouter, Response
from pydantic import BaseModel, BeforeValidator, ConfigDict
from sqlalchemy.engine import Connection

from backend import activities, clock, db
from backend.validation import OptionalText, conflict, field_error, not_found, required_id, required_text

c = db.contacts


def _check_email(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise ValueError("Enter an email address")
    value = value.strip()
    try:
        validate_email(value, check_deliverability=False)
    except EmailNotValidError:
        raise ValueError("Enter an email address such as jane@acme.com") from None
    return value


def _check_status(value: Any) -> str:
    if value in (None, ""):
        return "lead"
    if value not in db.CONTACT_STATUSES:
        raise ValueError("Pick Lead, Qualified or Customer")
    return value


class ContactIn(BaseModel):
    model_config = ConfigDict(validate_default=True)

    name: required_text("Enter a name") = None  # type: ignore[valid-type]
    email: Annotated[str, BeforeValidator(_check_email)] = None  # type: ignore[assignment]
    phone: OptionalText = None
    job_title: OptionalText = None
    organization_id: required_id("Pick an organization") = None  # type: ignore[valid-type]
    status: Annotated[str, BeforeValidator(_check_status)] = None  # type: ignore[assignment]
    # Set when the user has confirmed a move that clears them from open deals.
    confirm_move: bool = False


def _require(conn: Connection, contact_id: int) -> dict:
    row = db.row_dict(conn.execute(sa.select(c).where(c.c.id == contact_id)).first())
    if row is None:
        raise not_found("contact")
    return row


def _organization_name(conn: Connection, organization_id: int | None) -> str | None:
    if organization_id is None:
        return None
    return conn.execute(sa.select(db.organizations.c.name).where(db.organizations.c.id == organization_id)).scalar()


def _check_organization(conn: Connection, organization_id: int) -> None:
    if _organization_name(conn, organization_id) is None:
        raise field_error("organization_id", "Pick an organization")


def _check_unique_email(conn: Connection, email: str, contact_id: int | None) -> None:
    query = sa.select(c.c.id, c.c.name).where(c.c.email_lower == email.lower())
    if contact_id is not None:
        query = query.where(c.c.id != contact_id)
    existing = conn.execute(query).first()
    if existing is not None:
        raise conflict(
            f"{existing.name} already uses this email.",
            {"reason": "duplicate_email", "contact_id": existing.id, "contact_name": existing.name},
        )


def _open_deals_at(conn: Connection, contact_id: int, organization_id: int) -> list[dict]:
    d = db.deals
    query = (
        sa.select(d.c.id, d.c.name, d.c.stage, d.c.value)
        .where(d.c.main_contact_id == contact_id, d.c.organization_id == organization_id, d.c.stage.in_(db.OPEN_STAGES))
        .order_by(d.c.name, d.c.id)
    )
    return [dict(r._mapping) for r in conn.execute(query)]


def _with_figures(conn: Connection, contact: dict, last: dict | None = None) -> dict:
    if last is None:
        last = activities.last_activity_for_contacts(conn)
    return {
        **contact,
        "organization_name": _organization_name(conn, contact["organization_id"]),
        "last_activity": last.get(contact["id"]),
    }


def list_all(conn: Connection, status: str | None = None) -> list[dict]:
    o = db.organizations
    query = sa.select(c, o.c.name.label("organization_name")).select_from(c.outerjoin(o, c.c.organization_id == o.c.id))
    if status:
        query = query.where(c.c.status == status)
    last = activities.last_activity_for_contacts(conn)
    return [
        {**dict(r._mapping), "last_activity": last.get(r.id)}
        for r in conn.execute(query.order_by(c.c.name, c.c.id))
    ]


def get_one(conn: Connection, contact_id: int) -> dict:
    """One contact, with their organization and the deals they're main contact on."""
    contact = _with_figures(conn, _require(conn, contact_id))
    d, o = db.deals, db.organizations
    contact["deals"] = [
        dict(r._mapping)
        for r in conn.execute(
            sa.select(
                d.c.id, d.c.name, d.c.stage, d.c.value, d.c.probability, d.c.close_date, d.c.organization_id,
                o.c.name.label("organization_name"),
            )
            .select_from(d.outerjoin(o, d.c.organization_id == o.c.id))
            .where(d.c.main_contact_id == contact_id)
            .order_by(d.c.close_date, d.c.id)
        )
    ]
    return contact


def _values(data: ContactIn) -> dict:
    values = data.model_dump(exclude={"confirm_move"})
    values["email_lower"] = values["email"].lower()
    return values


def create(conn: Connection, data: ContactIn) -> dict:
    _check_organization(conn, data.organization_id)
    _check_unique_email(conn, data.email, None)
    now = clock.now()
    result = conn.execute(sa.insert(c).values(**_values(data), created_at=now, updated_at=now))
    return _with_figures(conn, _require(conn, result.inserted_primary_key[0]))


def update(conn: Connection, contact_id: int, data: ContactIn) -> dict:
    """Edit a contact. Moving them away from open deals they lead needs confirm_move."""
    existing = _require(conn, contact_id)
    _check_organization(conn, data.organization_id)
    _check_unique_email(conn, data.email, contact_id)
    now = clock.now()

    old_org = existing["organization_id"]
    if old_org is not None and old_org != data.organization_id:
        affected = _open_deals_at(conn, contact_id, old_org)
        if affected and not data.confirm_move:
            count = len(affected)
            raise conflict(
                f"{existing['name']} is the main contact on {count} open deal{'s' if count != 1 else ''} "
                f"at {_organization_name(conn, old_org)}.",
                {"reason": "move", "deals": affected},
            )
        if affected:
            conn.execute(
                sa.update(db.deals)
                .where(db.deals.c.id.in_([deal["id"] for deal in affected]))
                .values(main_contact_id=None, updated_at=now)
            )

    conn.execute(sa.update(c).where(c.c.id == contact_id).values(**_values(data), updated_at=now))
    return _with_figures(conn, _require(conn, contact_id))


def delete_impact(conn: Connection, contact_id: int) -> dict:
    _require(conn, contact_id)
    a = db.activities

    def count(*where) -> int:
        return conn.execute(sa.select(sa.func.count()).select_from(a).where(*where)).scalar_one()

    deals = conn.execute(
        sa.select(sa.func.count()).select_from(db.deals).where(db.deals.c.main_contact_id == contact_id)
    ).scalar_one()
    return {
        "activities_deleted": count(a.c.contact_id == contact_id, a.c.deal_id.is_(None)),
        "activities_kept": count(a.c.contact_id == contact_id, a.c.deal_id.is_not(None)),
        "deals_unlinked": deals,
    }


def delete(conn: Connection, contact_id: int) -> None:
    """Delete them, their activities except ones also on a deal, and clear them from their deals."""
    _require(conn, contact_id)
    a = db.activities
    now = clock.now()
    conn.execute(sa.delete(a).where(a.c.contact_id == contact_id, a.c.deal_id.is_(None)))
    conn.execute(sa.update(a).where(a.c.contact_id == contact_id).values(contact_id=None, updated_at=now))
    conn.execute(
        sa.update(db.deals).where(db.deals.c.main_contact_id == contact_id).values(main_contact_id=None, updated_at=now)
    )
    conn.execute(sa.delete(c).where(c.c.id == contact_id))


router = APIRouter(prefix="/api/contacts", tags=["contacts"])


@router.get("")
def list_route(status: str | None = None) -> list[dict]:
    with db.transaction() as conn:
        return list_all(conn, status)


@router.post("", status_code=201)
def create_route(data: ContactIn) -> dict:
    with db.transaction() as conn:
        return create(conn, data)


@router.get("/{contact_id}")
def get_route(contact_id: int) -> dict:
    with db.transaction() as conn:
        return get_one(conn, contact_id)


@router.put("/{contact_id}")
def update_route(contact_id: int, data: ContactIn) -> dict:
    with db.transaction() as conn:
        return update(conn, contact_id, data)


@router.get("/{contact_id}/delete-impact")
def delete_impact_route(contact_id: int) -> dict:
    with db.transaction() as conn:
        return delete_impact(conn, contact_id)


@router.delete("/{contact_id}", status_code=204)
def delete_route(contact_id: int) -> Response:
    with db.transaction() as conn:
        delete(conn, contact_id)
    return Response(status_code=204)
