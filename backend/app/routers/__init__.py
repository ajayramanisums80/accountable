import datetime as dt

import sqlalchemy as sa
from fastapi import HTTPException, status

from backend.app.db import tables as tbl
from backend.app.schemas import (
    CLOSED_STAGES,
    ActivityOut,
    ContactOut,
    DealOut,
    OrganizationOut,
)


def now_local_iso() -> str:
    """Return local system timestamp in ISO-8601 seconds precision."""
    return dt.datetime.now().isoformat(timespec="seconds")


def today_local_iso() -> str:
    """Return local system calendar date in YYYY-MM-DD."""
    return dt.date.today().isoformat()


def like_contains(column: sa.ColumnElement[str | None], search: str) -> sa.ColumnElement[bool]:
    """Build a case-insensitive substring predicate with SQL LIKE wildcards escaped."""
    cleaned = search.strip().lower()
    escaped = cleaned.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    return sa.func.lower(sa.func.coalesce(column, "")).like(f"%{escaped}%", escape="\\")


def fetch_org_out_map(
    conn: sa.Connection, org_ids: list[int] | None = None
) -> dict[int, OrganizationOut]:
    """Fetch OrganizationOut records keyed by organization id with contact/deal metrics."""
    org_stmt = sa.select(tbl.organizations)
    if org_ids is not None:
        if not org_ids:
            return {}
        org_stmt = org_stmt.where(tbl.organizations.c.id.in_(org_ids))

    org_rows = (
        conn.execute(org_stmt.order_by(sa.func.lower(tbl.organizations.c.name).asc()))
        .mappings()
        .all()
    )
    if not org_rows:
        return {}

    target_ids = [int(r["id"]) for r in org_rows]

    contact_counts_rows = conn.execute(
        sa.select(tbl.contacts.c.organization_id, sa.func.count().label("cnt"))
        .where(tbl.contacts.c.organization_id.in_(target_ids))
        .group_by(tbl.contacts.c.organization_id)
    ).all()
    contact_counts = {int(r[0]): int(r[1]) for r in contact_counts_rows}

    total_deal_counts_rows = conn.execute(
        sa.select(tbl.deals.c.organization_id, sa.func.count().label("cnt"))
        .where(tbl.deals.c.organization_id.in_(target_ids))
        .group_by(tbl.deals.c.organization_id)
    ).all()
    total_deal_counts = {int(r[0]): int(r[1]) for r in total_deal_counts_rows}

    deal_stats_rows = conn.execute(
        sa.select(
            tbl.deals.c.organization_id,
            sa.func.count().label("cnt"),
            sa.func.coalesce(sa.func.sum(tbl.deals.c.value), 0).label("val"),
        )
        .where(
            tbl.deals.c.organization_id.in_(target_ids),
            tbl.deals.c.stage.notin_(list(CLOSED_STAGES)),
        )
        .group_by(tbl.deals.c.organization_id)
    ).all()
    deal_counts = {int(r[0]): int(r[1]) for r in deal_stats_rows}
    deal_values = {int(r[0]): int(r[2]) for r in deal_stats_rows}

    result: dict[int, OrganizationOut] = {}
    for row in org_rows:
        oid = int(row["id"])
        result[oid] = OrganizationOut(
            id=oid,
            name=row["name"],
            website=row["website"],
            industry=row["industry"],
            notes=row["notes"],
            contacts_count=contact_counts.get(oid, 0),
            deals_count=total_deal_counts.get(oid, 0),
            open_deals_count=deal_counts.get(oid, 0),
            open_deals_value=deal_values.get(oid, 0),
            created_at=row["created_at"],
            updated_at=row["updated_at"],
        )
    return result


def fetch_contact_outs(
    conn: sa.Connection,
    contact_ids: list[int] | None = None,
    organization_id: int | None = None,
    status_filter: str | None = None,
    search: str | None = None,
) -> list[ContactOut]:
    """Fetch ContactOut records with organization name, deal count, and activity count."""
    stmt = (
        sa.select(
            tbl.contacts,
            tbl.organizations.c.name.label("organization_name"),
        )
        .select_from(
            tbl.contacts.outerjoin(
                tbl.organizations, tbl.contacts.c.organization_id == tbl.organizations.c.id
            )
        )
        .order_by(sa.func.lower(tbl.contacts.c.name).asc(), tbl.contacts.c.id.asc())
    )
    if contact_ids is not None:
        if not contact_ids:
            return []
        stmt = stmt.where(tbl.contacts.c.id.in_(contact_ids))
    if organization_id is not None:
        stmt = stmt.where(tbl.contacts.c.organization_id == organization_id)
    if status_filter and status_filter != "all":
        stmt = stmt.where(tbl.contacts.c.status == status_filter)
    if search and search.strip():
        q = search.strip()
        stmt = stmt.where(
            sa.or_(
                like_contains(tbl.contacts.c.name, q),
                like_contains(tbl.contacts.c.email, q),
                like_contains(tbl.contacts.c.phone, q),
                like_contains(tbl.contacts.c.job_title, q),
                like_contains(tbl.organizations.c.name, q),
            )
        )

    rows = conn.execute(stmt).mappings().all()
    if not rows:
        return []
    ids = [int(r["id"]) for r in rows]

    deal_counts = {
        int(r[0]): int(r[1])
        for r in conn.execute(
            sa.select(tbl.deals.c.main_contact_id, sa.func.count())
            .where(tbl.deals.c.main_contact_id.in_(ids))
            .group_by(tbl.deals.c.main_contact_id)
        ).all()
    }
    act_counts = {
        int(r[0]): int(r[1])
        for r in conn.execute(
            sa.select(tbl.activities.c.contact_id, sa.func.count())
            .where(tbl.activities.c.contact_id.in_(ids))
            .group_by(tbl.activities.c.contact_id)
        ).all()
    }

    return [
        ContactOut(
            id=int(r["id"]),
            name=r["name"],
            email=r["email"],
            phone=r["phone"],
            job_title=r["job_title"],
            organization_id=r["organization_id"],
            organization_name=r["organization_name"],
            status=r["status"],
            deals_count=deal_counts.get(int(r["id"]), 0),
            activities_count=act_counts.get(int(r["id"]), 0),
            created_at=r["created_at"],
            updated_at=r["updated_at"],
        )
        for r in rows
    ]


def fetch_deal_outs(
    conn: sa.Connection,
    deal_ids: list[int] | None = None,
    organization_id: int | None = None,
    contact_id: int | None = None,
    stage: str | None = None,
    search: str | None = None,
) -> list[DealOut]:
    """Fetch DealOut records ordered by stage position, enriched with org/contact names and overdue state."""
    stmt = (
        sa.select(
            tbl.deals,
            tbl.organizations.c.name.label("organization_name"),
            tbl.contacts.c.name.label("main_contact_name"),
        )
        .select_from(
            tbl.deals.outerjoin(
                tbl.organizations, tbl.deals.c.organization_id == tbl.organizations.c.id
            ).outerjoin(tbl.contacts, tbl.deals.c.main_contact_id == tbl.contacts.c.id)
        )
        .order_by(tbl.deals.c.stage.asc(), tbl.deals.c.position.asc(), tbl.deals.c.id.asc())
    )
    if deal_ids is not None:
        if not deal_ids:
            return []
        stmt = stmt.where(tbl.deals.c.id.in_(deal_ids))
    if organization_id is not None:
        stmt = stmt.where(tbl.deals.c.organization_id == organization_id)
    if contact_id is not None:
        stmt = stmt.where(tbl.deals.c.main_contact_id == contact_id)
    if stage:
        stmt = stmt.where(tbl.deals.c.stage == stage)
    if search and search.strip():
        q = search.strip()
        stmt = stmt.where(
            sa.or_(
                like_contains(tbl.deals.c.name, q),
                like_contains(tbl.deals.c.stage, q),
                like_contains(tbl.organizations.c.name, q),
                like_contains(tbl.contacts.c.name, q),
            )
        )

    rows = conn.execute(stmt).mappings().all()
    if not rows:
        return []
    ids = [int(r["id"]) for r in rows]
    today = today_local_iso()

    act_counts = {
        int(r[0]): int(r[1])
        for r in conn.execute(
            sa.select(tbl.activities.c.deal_id, sa.func.count())
            .where(tbl.activities.c.deal_id.in_(ids))
            .group_by(tbl.activities.c.deal_id)
        ).all()
    }

    return [
        DealOut(
            id=int(r["id"]),
            name=r["name"],
            organization_id=r["organization_id"],
            organization_name=r["organization_name"],
            main_contact_id=r["main_contact_id"],
            main_contact_name=r["main_contact_name"],
            stage=r["stage"],
            value=int(r["value"]),
            probability=int(r["probability"]),
            expected_revenue=round(int(r["value"]) * int(r["probability"]) / 100),
            close_date=r["close_date"],
            is_overdue=(r["stage"] not in CLOSED_STAGES and r["close_date"] < today),
            position=int(r["position"]),
            activities_count=act_counts.get(int(r["id"]), 0),
            created_at=r["created_at"],
            updated_at=r["updated_at"],
        )
        for r in rows
    ]


def fetch_activity_outs(
    conn: sa.Connection,
    where_clause: sa.ColumnElement[bool] | None = None,
    limit: int | None = None,
    include_source_labels: bool = False,
) -> list[ActivityOut]:
    """Fetch ActivityOut records ordered newest-first with linked Contact/Deal context."""
    stmt = (
        sa.select(
            tbl.activities,
            tbl.contacts.c.name.label("contact_name"),
            tbl.deals.c.name.label("deal_name"),
        )
        .select_from(
            tbl.activities.outerjoin(
                tbl.contacts, tbl.activities.c.contact_id == tbl.contacts.c.id
            ).outerjoin(tbl.deals, tbl.activities.c.deal_id == tbl.deals.c.id)
        )
        .order_by(tbl.activities.c.occurred_at.desc(), tbl.activities.c.id.desc())
    )
    if where_clause is not None:
        stmt = stmt.where(where_clause)
    if limit is not None:
        stmt = stmt.limit(limit)

    rows = conn.execute(stmt).mappings().all()
    today = today_local_iso()

    result: list[ActivityOut] = []
    for r in rows:
        follow_up_date = r["follow_up_date"]
        follow_up_done = bool(r["follow_up_done"])
        is_overdue = bool(follow_up_date and not follow_up_done and follow_up_date < today)
        source_label: str | None = None
        if include_source_labels:
            if r["deal_name"]:
                source_label = f"Deal: {r['deal_name']}"
            elif r["contact_name"]:
                source_label = f"Contact: {r['contact_name']}"

        result.append(
            ActivityOut(
                id=int(r["id"]),
                kind=r["kind"],
                contact_id=r["contact_id"],
                contact_name=r["contact_name"],
                deal_id=r["deal_id"],
                deal_name=r["deal_name"],
                description=r["description"],
                occurred_at=r["occurred_at"],
                follow_up_date=follow_up_date,
                follow_up_done=follow_up_done,
                is_follow_up_overdue=is_overdue,
                is_system=bool(r["is_system"]),
                source_label=source_label,
                created_at=r["created_at"],
                updated_at=r["updated_at"],
            )
        )
    return result


def ensure_exists(conn: sa.Connection, table: sa.Table, row_id: int, label: str) -> dict:
    """Return a row mapping by ID or raise 404 HTTPException."""
    row = conn.execute(sa.select(table).where(table.c.id == row_id)).mappings().first()
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"{label} not found.",
        )
    return dict(row)
