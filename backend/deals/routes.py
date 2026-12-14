"""Deals: the API routes from spec 2.3."""

from fastapi import APIRouter, Response

from backend import db
from backend.deals.fields import DealIn, MoveIn
from backend.deals.records import create, delete, delete_impact, get, list_all, move, pipeline, update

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
