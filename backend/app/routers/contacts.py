from typing import Annotated

import sqlalchemy as sa
from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy.exc import IntegrityError

from backend.app.db.engine import get_engine, require_inserted_id
from backend.app.db.tables import activities, contacts, deals, organizations
from backend.app.routers import (
    ensure_exists,
    fetch_activity_outs,
    fetch_contact_outs,
    fetch_deal_outs,
    fetch_org_out_map,
    now_local_iso,
)
from backend.app.schemas import (
    ContactCreate,
    ContactDeleteResult,
    ContactDetailOut,
    ContactOut,
    ContactStatus,
    ContactUpdate,
    PathId,
)

router = APIRouter(prefix="/api/contacts", tags=["contacts"])


def _require_valid_org(conn: sa.Connection, organization_id: int) -> None:
    if (
        conn.execute(
            sa.select(organizations.c.id).where(organizations.c.id == organization_id)
        ).first()
        is None
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Selected organization does not exist.",
        )


def _check_duplicate_email(conn: sa.Connection, email: str, exclude_id: int | None = None) -> None:
    stmt = sa.select(contacts.c.id).where(
        sa.func.lower(sa.func.trim(contacts.c.email)) == email.strip().lower()
    )
    if exclude_id is not None:
        stmt = stmt.where(contacts.c.id != exclude_id)
    if conn.execute(stmt).first() is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A contact with this email already exists.",
        )


@router.get("", response_model=list[ContactOut])
def list_contacts(
    status_filter: Annotated[ContactStatus | None, Query(alias="status")] = None,
    search: Annotated[str | None, Query()] = None,
) -> list[ContactOut]:
    engine = get_engine()
    with engine.connect() as conn:
        return fetch_contact_outs(
            conn,
            status_filter=status_filter,
            search=search.strip() if search else None,
        )


@router.post("", response_model=ContactOut, status_code=status.HTTP_201_CREATED)
def create_contact(payload: ContactCreate) -> ContactOut:
    engine = get_engine()
    now = now_local_iso()
    try:
        with engine.begin() as conn:
            _require_valid_org(conn, payload.organization_id)
            _check_duplicate_email(conn, payload.email)
            res = conn.execute(
                sa.insert(contacts).values(
                    name=payload.name,
                    email=payload.email,
                    phone=payload.phone,
                    job_title=payload.job_title,
                    organization_id=payload.organization_id,
                    status=payload.status,
                    created_at=now,
                    updated_at=now,
                )
            )
            contact_id = require_inserted_id(res)
            return fetch_contact_outs(conn, contact_ids=[contact_id])[0]
    except IntegrityError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A contact with this email already exists.",
        ) from exc


@router.get("/{contact_id}", response_model=ContactDetailOut)
def get_contact_detail(contact_id: PathId) -> ContactDetailOut:
    engine = get_engine()
    with engine.connect() as conn:
        ensure_exists(conn, contacts, contact_id, "Contact")
        contact_out = fetch_contact_outs(conn, contact_ids=[contact_id])[0]
        org_out = (
            fetch_org_out_map(conn, [contact_out.organization_id]).get(contact_out.organization_id)
            if contact_out.organization_id is not None
            else None
        )
        contact_deals = fetch_deal_outs(conn, contact_id=contact_id)
        timeline = fetch_activity_outs(conn, where_clause=(activities.c.contact_id == contact_id))
        return ContactDetailOut(
            contact=contact_out,
            organization=org_out,
            deals=contact_deals,
            timeline=timeline,
        )


@router.patch("/{contact_id}", response_model=ContactOut)
def update_contact(contact_id: PathId, payload: ContactUpdate) -> ContactOut:
    engine = get_engine()
    fields = payload.model_fields_set
    now = now_local_iso()
    try:
        with engine.begin() as conn:
            existing = ensure_exists(conn, contacts, contact_id, "Contact")
            values: dict[str, object] = {"updated_at": now}
            if "name" in fields and payload.name is not None:
                values["name"] = payload.name
            if "email" in fields and payload.email is not None:
                _check_duplicate_email(conn, payload.email, exclude_id=contact_id)
                values["email"] = payload.email
            if "phone" in fields:
                values["phone"] = payload.phone
            if "job_title" in fields:
                values["job_title"] = payload.job_title
            if "status" in fields and payload.status is not None:
                values["status"] = payload.status
            if "organization_id" in fields and payload.organization_id is not None:
                _require_valid_org(conn, payload.organization_id)
                values["organization_id"] = payload.organization_id
            elif existing["organization_id"] is None:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                    detail="Organization is required for a contact.",
                )

            conn.execute(sa.update(contacts).where(contacts.c.id == contact_id).values(**values))
            return fetch_contact_outs(conn, contact_ids=[contact_id])[0]
    except IntegrityError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A contact with this email already exists.",
        ) from exc


@router.delete("/{contact_id}", response_model=ContactDeleteResult)
def delete_contact(contact_id: PathId) -> ContactDeleteResult:
    engine = get_engine()
    now = now_local_iso()
    with engine.begin() as conn:
        ensure_exists(conn, contacts, contact_id, "Contact")
        deleted_activities = conn.execute(
            sa.select(sa.func.count())
            .select_from(activities)
            .where(activities.c.contact_id == contact_id)
        ).scalar_one()
        unlinked_deals = conn.execute(
            sa.select(sa.func.count())
            .select_from(deals)
            .where(deals.c.main_contact_id == contact_id)
        ).scalar_one()

        conn.execute(sa.delete(activities).where(activities.c.contact_id == contact_id))
        conn.execute(
            sa.update(deals)
            .where(deals.c.main_contact_id == contact_id)
            .values(main_contact_id=None, updated_at=now)
        )
        conn.execute(sa.delete(contacts).where(contacts.c.id == contact_id))

        return ContactDeleteResult(
            deleted_id=contact_id,
            deleted_activities=int(deleted_activities),
            unlinked_deals=int(unlinked_deals),
        )
