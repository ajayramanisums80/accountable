"""The reset route for the end-to-end tests. main.py mounts it only when ACCOUNTABLE_TEST=1."""

from fastapi import APIRouter

from backend import db, seed

router = APIRouter(prefix="/api/test", tags=["test"])


@router.post("/reset")
def reset() -> dict:
    """Put the sample data back, so each end-to-end test starts the same way."""
    with db.transaction() as conn:
        seed.seed(conn)
    return {"status": "ok"}
