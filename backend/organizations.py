"""Organizations: their fields, figures, delete rules and routes."""

import re
from typing import Annotated, Any

import sqlalchemy as sa
from fastapi import APIRouter, Response
from pydantic import BeforeValidator
from sqlalchemy.engine import Connection

from backend import activities, clock, db
from backend.validation import FormIn, OptionalText, not_found, required_text

o = db.organizations

_WEBSITE = re.compile(
    r"^(https?://)?([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}(:\d{1,5})?([/?#]\S*)?$",
    re.IGNORECASE,
)


def _check_website(value: Any) -> Any:
    if value is None or (isinstance(value, str) and not value.strip()):
        return None
    if not isinstance(value, str) or not _WEBSITE.match(value.strip()):
        raise ValueError("Enter a web address such as acme.com")
    return value.strip()


class OrganizationIn(FormIn):
    name: Annotated[str, required_text("Enter a name")]
    website: Annotated[str | None, BeforeValidator(_check_website)] = None
    industry: OptionalText = None
    notes: OptionalText = None


def _require(conn: Connection, organization_id: int) -> dict:
    row = db.row_dict(conn.execute(sa.select(o).where(o.c.id == organization_id)).first())
    if row is None:
        raise not_found("organization")
    return row


def _deal_figures(conn: Connection) -> dict[int, dict]:
    """Per organization: open deal count, open pipeline and revenue won."""
    d = db.deals
    is_open = d.c.stage.in_(db.OPEN_STAGES)
    query = (
        sa.select(
            d.c.organization_id,
            sa.func.sum(sa.case((is_open, 1), else_=0)),
            sa.func.sum(sa.case((is_open, d.c.value), else_=0)),
            sa.func.sum(sa.case((d.c.stage == "won", d.c.value), else_=0)),
        )
        .where(d.c.organization_id.is_not(None))
        .group_by(d.c.organization_id)
    )
    return {
        org_id: {"open_deal_count": int(count or 0), "open_pipeline": int(pipeline or 0), "revenue_won": int(won or 0)}
        for org_id, count, pipeline, won in conn.execute(query)
    }


def _contact_counts(conn: Connection) -> dict[int, int]:
    c = db.contacts
    query = (
        sa.select(c.c.organization_id, sa.func.count())
        .where(c.c.organization_id.is_not(None))
        .group_by(c.c.organization_id)
    )
    return dict(conn.execute(query).all())


def list_all(conn: Connection) -> list[dict]:
    """Every organization, with the figures for the table."""
    contacts = _contact_counts(conn)
    deals = _deal_figures(conn)
    last = activities.last_activity_for_organizations(conn)
    result = []
    for row in conn.execute(sa.select(o).order_by(o.c.name, o.c.id)):
        org = dict(row._mapping)
        figures = deals.get(org["id"], {})
        org["contact_count"] = contacts.get(org["id"], 0)
        org["open_deal_count"] = figures.get("open_deal_count", 0)
        org["open_pipeline"] = figures.get("open_pipeline", 0)
        org["last_activity"] = last.get(org["id"])
        result.append(org)
    return result


def get_one(conn: Connection, organization_id: int) -> dict:
    """One organization, with its four figures, its contacts and its deals."""
    org = _require(conn, organization_id)
    c, d = db.contacts, db.deals
    last = activities.last_activity_for_contacts(conn)
    its_contacts = [
        {**dict(r._mapping), "last_activity": last.get(r.id)}
        for r in conn.execute(
            sa.select(c.c.id, c.c.name, c.c.email, c.c.job_title, c.c.status)
            .where(c.c.organization_id == organization_id)
            .order_by(c.c.name, c.c.id)
        )
    ]
    its_deals = [
        dict(r._mapping)
        for r in conn.execute(
            sa.select(
                d.c.id,
                d.c.name,
                d.c.stage,
                d.c.value,
                d.c.probability,
                d.c.close_date,
                d.c.main_contact_id,
                c.c.name.label("main_contact_name"),
            )
            .select_from(d.outerjoin(c, d.c.main_contact_id == c.c.id))
            .where(d.c.organization_id == organization_id)
            .order_by(d.c.close_date, d.c.id)
        )
    ]
    open_deals = [x for x in its_deals if x["stage"] in db.OPEN_STAGES]
    org["figures"] = {
        "contact_count": len(its_contacts),
        "open_deal_count": len(open_deals),
        "open_pipeline": sum(x["value"] for x in open_deals),
        "revenue_won": sum(x["value"] for x in its_deals if x["stage"] == "won"),
    }
    org["contacts"] = its_contacts
    org["deals"] = its_deals
    org["last_activity"] = activities.last_activity_for_organizations(conn).get(organization_id)
    return org


def create(conn: Connection, data: OrganizationIn) -> dict:
    now = clock.now()
    result = conn.execute(sa.insert(o).values(**data.model_dump(), created_at=now, updated_at=now).returning(o.c.id))
    return _require(conn, result.scalar_one())


def update(conn: Connection, organization_id: int, data: OrganizationIn) -> dict:
    _require(conn, organization_id)
    conn.execute(sa.update(o).where(o.c.id == organization_id).values(**data.model_dump(), updated_at=clock.now()))
    return _require(conn, organization_id)


def delete_impact(conn: Connection, organization_id: int) -> dict:
    _require(conn, organization_id)
    contacts = conn.execute(
        sa.select(sa.func.count()).select_from(db.contacts).where(db.contacts.c.organization_id == organization_id)
    ).scalar_one()
    deals = conn.execute(
        sa.select(sa.func.count()).select_from(db.deals).where(db.deals.c.organization_id == organization_id)
    ).scalar_one()
    return {"contacts": contacts, "deals": deals}


def delete(conn: Connection, organization_id: int) -> None:
    """Delete it. Its contacts and deals are kept, with no organization, and so flagged."""
    _require(conn, organization_id)
    now = clock.now()
    for table in (db.contacts, db.deals):
        conn.execute(
            sa.update(table)
            .where(table.c.organization_id == organization_id)
            .values(organization_id=None, updated_at=now)
        )
    conn.execute(sa.delete(o).where(o.c.id == organization_id))


router = APIRouter(prefix="/api/organizations", tags=["organizations"])


@router.get("")
def list_route() -> list[dict]:
    with db.transaction() as conn:
        return list_all(conn)


@router.post("", status_code=201)
def create_route(data: OrganizationIn) -> dict:
    with db.transaction() as conn:
        return create(conn, data)


@router.get("/{organization_id}")
def get_route(organization_id: int) -> dict:
    with db.transaction() as conn:
        return get_one(conn, organization_id)


@router.put("/{organization_id}")
def update_route(organization_id: int, data: OrganizationIn) -> dict:
    with db.transaction() as conn:
        return update(conn, organization_id, data)


@router.get("/{organization_id}/delete-impact")
def delete_impact_route(organization_id: int) -> dict:
    with db.transaction() as conn:
        return delete_impact(conn, organization_id)


@router.delete("/{organization_id}", status_code=204)
def delete_route(organization_id: int) -> Response:
    with db.transaction() as conn:
        delete(conn, organization_id)
    return Response(status_code=204)
