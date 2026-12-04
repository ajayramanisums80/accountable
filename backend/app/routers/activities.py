import sqlalchemy as sa
from fastapi import APIRouter, HTTPException, status

from backend.app.db.engine import get_engine, require_inserted_id
from backend.app.db.tables import activities, contacts, deals
from backend.app.routers import ensure_exists, fetch_activity_outs, now_local_iso
from backend.app.schemas import ActivityCreate, ActivityOut, ActivityUpdate, PathId

router = APIRouter(prefix="/api/activities", tags=["activities"])


@router.post("", response_model=ActivityOut, status_code=status.HTTP_201_CREATED)
def create_activity(payload: ActivityCreate) -> ActivityOut:
    engine = get_engine()
    now = now_local_iso()
    with engine.begin() as conn:
        if payload.contact_id is not None:
            if (
                conn.execute(
                    sa.select(contacts.c.id).where(contacts.c.id == payload.contact_id)
                ).first()
                is None
            ):
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                    detail="Selected contact does not exist.",
                )
        if payload.deal_id is not None:
            if (
                conn.execute(sa.select(deals.c.id).where(deals.c.id == payload.deal_id)).first()
                is None
            ):
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                    detail="Selected deal does not exist.",
                )

        follow_up_done = payload.follow_up_done if payload.follow_up_date is not None else False
        res = conn.execute(
            sa.insert(activities).values(
                kind=payload.kind,
                contact_id=payload.contact_id,
                deal_id=payload.deal_id,
                description=payload.description,
                occurred_at=payload.occurred_at,
                follow_up_date=payload.follow_up_date,
                follow_up_done=follow_up_done,
                is_system=False,
                created_at=now,
                updated_at=now,
            )
        )
        activity_id = require_inserted_id(res)
        return fetch_activity_outs(conn, where_clause=(activities.c.id == activity_id))[0]


@router.patch("/{activity_id}", response_model=ActivityOut)
def update_activity(activity_id: PathId, payload: ActivityUpdate) -> ActivityOut:
    engine = get_engine()
    fields = payload.model_fields_set
    now = now_local_iso()
    with engine.begin() as conn:
        existing = ensure_exists(conn, activities, activity_id, "Activity")
        if existing["is_system"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="System stage-change entries cannot be edited.",
            )

        values: dict[str, object] = {"updated_at": now}
        if "kind" in fields and payload.kind is not None:
            values["kind"] = payload.kind
        if "description" in fields and payload.description is not None:
            values["description"] = payload.description
        if "occurred_at" in fields and payload.occurred_at is not None:
            values["occurred_at"] = payload.occurred_at
        if "follow_up_date" in fields:
            values["follow_up_date"] = payload.follow_up_date
            if payload.follow_up_date is None:
                values["follow_up_done"] = False
        if "follow_up_done" in fields and payload.follow_up_done is not None:
            target_date = values.get("follow_up_date", existing["follow_up_date"])
            values["follow_up_done"] = payload.follow_up_done if target_date is not None else False

        conn.execute(sa.update(activities).where(activities.c.id == activity_id).values(**values))
        return fetch_activity_outs(conn, where_clause=(activities.c.id == activity_id))[0]


@router.delete("/{activity_id}")
def delete_activity(activity_id: PathId) -> dict[str, int]:
    engine = get_engine()
    with engine.begin() as conn:
        existing = ensure_exists(conn, activities, activity_id, "Activity")
        if existing["is_system"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="System stage-change entries cannot be deleted.",
            )
        conn.execute(sa.delete(activities).where(activities.c.id == activity_id))
        return {"deleted_id": activity_id}
