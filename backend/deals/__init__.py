"""Deals: their fields, the stage rules, the board and routes.

A folder since it grew past about 400 lines (spec 2.4):
- fields.py: the stage constants, the request models and one deal's figures;
- rules.py: places on the board and the stage rules, which every stage change goes through;
- records.py: reading deals and the board, and adding, editing, moving and deleting;
- routes.py: the API routes.

Other modules use `from backend import deals` and the names below.
"""

from backend.deals.fields import (
    CLOSED_STAGES,
    MAX_VALUE,
    OPEN_STAGES,
    STAGE_KEYS,
    STAGES,
    USUAL_PROBABILITY,
    DealIn,
    MoveIn,
    expected,
    is_late,
    round_dollars,
)
from backend.deals.records import create, delete, delete_impact, get, list_all, move, pipeline, update
from backend.deals.rules import apply_stage
from backend.deals.routes import router

__all__ = [
    "CLOSED_STAGES",
    "MAX_VALUE",
    "OPEN_STAGES",
    "STAGE_KEYS",
    "STAGES",
    "USUAL_PROBABILITY",
    "DealIn",
    "MoveIn",
    "apply_stage",
    "create",
    "delete",
    "delete_impact",
    "expected",
    "get",
    "is_late",
    "list_all",
    "move",
    "pipeline",
    "round_dollars",
    "router",
    "update",
]
