from typing import Annotated

import sqlalchemy as sa
from fastapi import APIRouter, HTTPException, Query, status

from backend.app.db.engine import get_engine, require_inserted_id
from backend.app.db.tables import activities, contacts, deals, organizations
from backend.app.routers import (
    ensure_exists,
    fetch_activity_outs,
    fetch_contact_outs,
    fetch_deal_outs,
    fetch_org_out_map,
    now_local_iso,
    today_local_iso,
)
from backend.app.schemas import (
    CLOSED_STAGES,
    STAGE_DEFAULT_PROBABILITY,
    DealCreate,
    DealDeleteResult,
    DealDetailOut,
    DealMoveRequest,
    DealOut,
    DealStage,
    DealUpdate,
    PathId,
)

router = APIRouter(prefix="/api/deals", tags=["deals"])


def _validate_org_and_contact(
    conn: sa.Connection,
    organization_id: int | None,
    main_contact_id: int | None,
) -> None:
    if organization_id is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Organization is required for a deal.",
        )
    if main_contact_id is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Main contact is required for a deal.",
        )
    org_row = conn.execute(
        sa.select(organizations.c.id).where(organizations.c.id == organization_id)
    ).first()
    if org_row is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Selected organization does not exist.",
        )
    contact_row = (
        conn.execute(
            sa.select(contacts.c.id, contacts.c.organization_id).where(
                contacts.c.id == main_contact_id
            )
        )
        .mappings()
        .first()
    )
    if contact_row is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Selected main contact does not exist.",
        )
    if contact_row["organization_id"] != organization_id:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Main contact must belong to the selected organization.",
        )


def _stage_deal_ids(conn: sa.Connection, stage: str, exclude_id: int | None = None) -> list[int]:
    stmt = (
        sa.select(deals.c.id)
        .where(deals.c.stage == stage)
        .order_by(deals.c.position.asc(), deals.c.id.asc())
    )
    if exclude_id is not None:
        stmt = stmt.where(deals.c.id != exclude_id)
    return [int(r[0]) for r in conn.execute(stmt).all()]


def _write_positions(conn: sa.Connection, ordered_ids: list[int]) -> None:
    for idx, did in enumerate(ordered_ids):
        conn.execute(sa.update(deals).where(deals.c.id == did).values(position=idx))


def _insert_stage_change(
    conn: sa.Connection,
    deal_id: int,
    old_stage: str,
    new_stage: str,
    timestamp: str,
) -> None:
    conn.execute(
        sa.insert(activities).values(
            kind="stage_change",
            contact_id=None,
            deal_id=deal_id,
            description=f"Moved from {old_stage} to {new_stage}",
            occurred_at=timestamp,
            follow_up_date=None,
            follow_up_done=False,
            is_system=True,
            created_at=timestamp,
            updated_at=timestamp,
        )
    )


@router.get("", response_model=list[DealOut])
def list_deals(
    search: Annotated[str | None, Query()] = None,
    stage: Annotated[DealStage | None, Query()] = None,
) -> list[DealOut]:
    engine = get_engine()
    with engine.connect() as conn:
        return fetch_deal_outs(
            conn,
            stage=stage,
            search=search.strip() if search else None,
        )


@router.post("", response_model=DealOut, status_code=status.HTTP_201_CREATED)
def create_deal(payload: DealCreate) -> DealOut:
    engine = get_engine()
    now = now_local_iso()
    with engine.begin() as conn:
        _validate_org_and_contact(conn, payload.organization_id, payload.main_contact_id)
        probability = (
            payload.probability
            if payload.probability is not None
            else STAGE_DEFAULT_PROBABILITY[payload.stage]
        )
        existing_ids = _stage_deal_ids(conn, payload.stage)
        insert_pos = (
            min(payload.insert_at, len(existing_ids)) if payload.insert_at is not None else 0
        )
        res = conn.execute(
            sa.insert(deals).values(
                name=payload.name,
                organization_id=payload.organization_id,
                main_contact_id=payload.main_contact_id,
                stage=payload.stage,
                value=payload.value,
                probability=probability,
                close_date=payload.close_date,
                position=insert_pos,
                created_at=now,
                updated_at=now,
            )
        )
        deal_id = require_inserted_id(res)
        ordered = existing_ids[:insert_pos] + [deal_id] + existing_ids[insert_pos:]
        _write_positions(conn, ordered)
        return fetch_deal_outs(conn, deal_ids=[deal_id])[0]


@router.get("/{deal_id}", response_model=DealDetailOut)
def get_deal_detail(deal_id: PathId) -> DealDetailOut:
    engine = get_engine()
    with engine.connect() as conn:
        ensure_exists(conn, deals, deal_id, "Deal")
        deal_out = fetch_deal_outs(conn, deal_ids=[deal_id])[0]
        org_out = (
            fetch_org_out_map(conn, [deal_out.organization_id]).get(deal_out.organization_id)
            if deal_out.organization_id is not None
            else None
        )
        contact_out = (
            fetch_contact_outs(conn, contact_ids=[deal_out.main_contact_id])[0]
            if deal_out.main_contact_id is not None
            else None
        )
        timeline = fetch_activity_outs(conn, where_clause=(activities.c.deal_id == deal_id))
        return DealDetailOut(
            deal=deal_out,
            organization=org_out,
            main_contact=contact_out,
            timeline=timeline,
        )


@router.patch("/{deal_id}", response_model=DealOut)
def update_deal(deal_id: PathId, payload: DealUpdate) -> DealOut:
    engine = get_engine()
    fields = payload.model_fields_set
    now = now_local_iso()
    today = today_local_iso()

    with engine.begin() as conn:
        existing = ensure_exists(conn, deals, deal_id, "Deal")
        target_org = (
            payload.organization_id if "organization_id" in fields else existing["organization_id"]
        )
        target_contact = (
            payload.main_contact_id if "main_contact_id" in fields else existing["main_contact_id"]
        )
        _validate_org_and_contact(conn, target_org, target_contact)

        old_stage = existing["stage"]
        new_stage = (
            payload.stage if ("stage" in fields and payload.stage is not None) else old_stage
        )
        stage_changed = new_stage != old_stage

        values: dict[str, object] = {
            "organization_id": target_org,
            "main_contact_id": target_contact,
            "updated_at": now,
        }
        if "name" in fields and payload.name is not None:
            values["name"] = payload.name
        if "value" in fields and payload.value is not None:
            values["value"] = payload.value

        if stage_changed:
            values["stage"] = new_stage
            if "probability" in fields and payload.probability is not None:
                values["probability"] = payload.probability
            else:
                values["probability"] = STAGE_DEFAULT_PROBABILITY[new_stage]

            close_overridden = (
                "close_date" in fields
                and payload.close_date is not None
                and payload.close_date != existing["close_date"]
            )
            if new_stage in CLOSED_STAGES and not close_overridden:
                values["close_date"] = today
            elif "close_date" in fields and payload.close_date is not None:
                values["close_date"] = payload.close_date

            remaining_old = _stage_deal_ids(conn, old_stage, exclude_id=deal_id)
            _write_positions(conn, remaining_old)
            conn.execute(
                sa.update(deals)
                .where(deals.c.stage == new_stage)
                .values(position=deals.c.position + 1)
            )
            values["position"] = 0
            _insert_stage_change(conn, deal_id, old_stage, new_stage, now)
        else:
            if "probability" in fields and payload.probability is not None:
                values["probability"] = payload.probability
            if "close_date" in fields and payload.close_date is not None:
                values["close_date"] = payload.close_date

        conn.execute(sa.update(deals).where(deals.c.id == deal_id).values(**values))
        return fetch_deal_outs(conn, deal_ids=[deal_id])[0]


@router.post("/{deal_id}/move", response_model=DealOut)
def move_deal(deal_id: PathId, payload: DealMoveRequest) -> DealOut:
    engine = get_engine()
    now = now_local_iso()
    today = today_local_iso()

    with engine.begin() as conn:
        existing = ensure_exists(conn, deals, deal_id, "Deal")
        old_stage = existing["stage"]
        new_stage = payload.stage

        if old_stage == new_stage:
            ordered = _stage_deal_ids(conn, old_stage, exclude_id=deal_id)
            target_pos = min(max(payload.position, 0), len(ordered))
            ordered.insert(target_pos, deal_id)
            _write_positions(conn, ordered)
            conn.execute(sa.update(deals).where(deals.c.id == deal_id).values(updated_at=now))
        else:
            remaining_old = _stage_deal_ids(conn, old_stage, exclude_id=deal_id)
            _write_positions(conn, remaining_old)

            target_ordered = _stage_deal_ids(conn, new_stage, exclude_id=deal_id)
            target_pos = min(max(payload.position, 0), len(target_ordered))
            target_ordered.insert(target_pos, deal_id)

            new_close_date = today if new_stage in CLOSED_STAGES else existing["close_date"]
            conn.execute(
                sa.update(deals)
                .where(deals.c.id == deal_id)
                .values(
                    stage=new_stage,
                    probability=STAGE_DEFAULT_PROBABILITY[new_stage],
                    close_date=new_close_date,
                    position=target_pos,
                    updated_at=now,
                )
            )
            _write_positions(conn, target_ordered)
            _insert_stage_change(conn, deal_id, old_stage, new_stage, now)

        return fetch_deal_outs(conn, deal_ids=[deal_id])[0]


@router.delete("/{deal_id}", response_model=DealDeleteResult)
def delete_deal(deal_id: PathId) -> DealDeleteResult:
    engine = get_engine()
    with engine.begin() as conn:
        existing = ensure_exists(conn, deals, deal_id, "Deal")
        deleted_activities = conn.execute(
            sa.select(sa.func.count())
            .select_from(activities)
            .where(activities.c.deal_id == deal_id)
        ).scalar_one()
        conn.execute(sa.delete(activities).where(activities.c.deal_id == deal_id))
        conn.execute(sa.delete(deals).where(deals.c.id == deal_id))
        _write_positions(conn, _stage_deal_ids(conn, existing["stage"]))
        return DealDeleteResult(deleted_id=deal_id, deleted_activities=int(deleted_activities))
