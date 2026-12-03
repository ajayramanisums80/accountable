import sqlalchemy as sa
from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy.exc import IntegrityError

from backend.app.db.engine import get_engine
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
    OrganizationCreate,
    OrganizationDeleteResult,
    OrganizationDetailOut,
    OrganizationOut,
    OrganizationUpdate,
)

router = APIRouter(prefix="/api/organizations", tags=["organizations"])


def _check_duplicate_name(conn: sa.Connection, name: str, exclude_id: int | None = None) -> None:
    stmt = sa.select(organizations.c.id).where(
        sa.func.lower(sa.func.trim(organizations.c.name)) == name.strip().lower()
    )
    if exclude_id is not None:
        stmt = stmt.where(organizations.c.id != exclude_id)
    if conn.execute(stmt).first() is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An organization with this name already exists.",
        )


@router.get("", response_model=list[OrganizationOut])
def list_organizations(search: str | None = Query(default=None)) -> list[OrganizationOut]:
    engine = get_engine()
    with engine.connect() as conn:
        stmt = sa.select(organizations.c.id).order_by(sa.func.lower(organizations.c.name).asc())
        if search and search.strip():
            term = f"%{search.strip().lower()}%"
            stmt = stmt.where(
                sa.or_(
                    sa.func.lower(organizations.c.name).like(term),
                    sa.func.lower(sa.func.coalesce(organizations.c.industry, "")).like(term),
                    sa.func.lower(sa.func.coalesce(organizations.c.website, "")).like(term),
                    sa.func.lower(sa.func.coalesce(organizations.c.notes, "")).like(term),
                )
            )
        ids = [int(r[0]) for r in conn.execute(stmt).all()]
        org_map = fetch_org_out_map(conn, ids)
        return [org_map[oid] for oid in ids if oid in org_map]


@router.post("", response_model=OrganizationOut, status_code=status.HTTP_201_CREATED)
def create_organization(payload: OrganizationCreate) -> OrganizationOut:
    engine = get_engine()
    now = now_local_iso()
    try:
        with engine.begin() as conn:
            _check_duplicate_name(conn, payload.name)
            res = conn.execute(
                sa.insert(organizations).values(
                    name=payload.name,
                    website=payload.website,
                    industry=payload.industry,
                    notes=payload.notes,
                    created_at=now,
                    updated_at=now,
                )
            )
            org_id = int(res.inserted_primary_key[0])
            return fetch_org_out_map(conn, [org_id])[org_id]
    except IntegrityError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An organization with this name already exists.",
        ) from exc


@router.get("/{org_id}", response_model=OrganizationDetailOut)
def get_organization_detail(org_id: int) -> OrganizationDetailOut:
    engine = get_engine()
    with engine.connect() as conn:
        ensure_exists(conn, organizations, org_id, "Organization")
        org_out = fetch_org_out_map(conn, [org_id])[org_id]
        org_contacts = fetch_contact_outs(conn, organization_id=org_id)
        org_deals = fetch_deal_outs(conn, organization_id=org_id)
        contact_ids = [c.id for c in org_contacts]
        deal_ids = [d.id for d in org_deals]

        clauses = []
        if contact_ids:
            clauses.append(activities.c.contact_id.in_(contact_ids))
        if deal_ids:
            clauses.append(activities.c.deal_id.in_(deal_ids))

        timeline = (
            fetch_activity_outs(conn, where_clause=sa.or_(*clauses), include_source_labels=True)
            if clauses
            else []
        )
        return OrganizationDetailOut(
            organization=org_out,
            contacts=org_contacts,
            deals=org_deals,
            timeline=timeline,
        )


@router.patch("/{org_id}", response_model=OrganizationOut)
def update_organization(org_id: int, payload: OrganizationUpdate) -> OrganizationOut:
    engine = get_engine()
    fields = payload.model_fields_set
    now = now_local_iso()
    try:
        with engine.begin() as conn:
            ensure_exists(conn, organizations, org_id, "Organization")
            values: dict[str, object] = {"updated_at": now}
            if "name" in fields and payload.name is not None:
                _check_duplicate_name(conn, payload.name, exclude_id=org_id)
                values["name"] = payload.name
            if "website" in fields:
                values["website"] = payload.website
            if "industry" in fields:
                values["industry"] = payload.industry
            if "notes" in fields:
                values["notes"] = payload.notes

            conn.execute(sa.update(organizations).where(organizations.c.id == org_id).values(**values))
            return fetch_org_out_map(conn, [org_id])[org_id]
    except IntegrityError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An organization with this name already exists.",
        ) from exc


@router.delete("/{org_id}", response_model=OrganizationDeleteResult)
def delete_organization(org_id: int) -> OrganizationDeleteResult:
    engine = get_engine()
    now = now_local_iso()
    with engine.begin() as conn:
        ensure_exists(conn, organizations, org_id, "Organization")
        unlinked_contacts = conn.execute(
            sa.select(sa.func.count())
            .select_from(contacts)
            .where(contacts.c.organization_id == org_id)
        ).scalar_one()
        unlinked_deals = conn.execute(
            sa.select(sa.func.count())
            .select_from(deals)
            .where(deals.c.organization_id == org_id)
        ).scalar_one()

        conn.execute(
            sa.update(contacts)
            .where(contacts.c.organization_id == org_id)
            .values(organization_id=None, updated_at=now)
        )
        conn.execute(
            sa.update(deals)
            .where(deals.c.organization_id == org_id)
            .values(organization_id=None, updated_at=now)
        )
        conn.execute(sa.delete(organizations).where(organizations.c.id == org_id))

        return OrganizationDeleteResult(
            deleted_id=org_id,
            unlinked_contacts=int(unlinked_contacts),
            unlinked_deals=int(unlinked_deals),
        )
