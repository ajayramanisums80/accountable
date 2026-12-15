"""Deals: the stage constants, the request models and the figures for one deal."""

from datetime import date
from typing import Annotated, Any

from pydantic import BaseModel, BeforeValidator

from backend import clock, db
from backend.validation import (
    FormIn,
    optional_whole_number,
    required_date,
    required_id,
    required_text,
    whole_number,
)

STAGES = db.STAGES
STAGE_KEYS = db.STAGE_KEYS
USUAL_PROBABILITY = db.USUAL_PROBABILITY
OPEN_STAGES = db.OPEN_STAGES
CLOSED_STAGES = db.CLOSED_STAGES
# The largest deal value, a trillion dollars. Without a limit, a huge number
# overflows the database's 64-bit integers and the save fails with a 500.
MAX_VALUE = 1_000_000_000_000


def _check_stage(value: Any) -> str:
    if value in (None, ""):
        return "new"
    if value not in STAGE_KEYS:
        raise ValueError("Pick a stage")
    return value


class DealIn(FormIn):
    name: Annotated[str, required_text("Enter a name")]
    organization_id: Annotated[int, required_id("Pick an organization")]
    main_contact_id: Annotated[int, required_id("Pick a main contact")]
    stage: Annotated[str, BeforeValidator(_check_stage)] = "new"
    value: Annotated[
        int,
        whole_number(
            "Enter a whole number of dollars, such as 12500", 0, MAX_VALUE, "Enter a value up to $1,000,000,000,000"
        ),
    ]
    probability: Annotated[int | None, optional_whole_number("Enter a whole percentage from 0 to 100", 0, 100)] = None
    close_date: Annotated[date, required_date("Enter a close date")]
    # Whether the user typed the field after picking the stage, so it wins over rules 1 and 2.
    probability_typed: bool = False
    close_date_typed: bool = False


class MoveIn(BaseModel):
    stage: Annotated[str, BeforeValidator(_check_stage)]
    index: int = 0


# Figures


def is_late(deal: dict, today: date | None = None) -> bool:
    """An open deal is late when its close date is before today."""
    return deal["stage"] in OPEN_STAGES and deal["close_date"] < (today or clock.today())


def expected(value: int, probability: int) -> int:
    """Value times probability, rounded to the dollar."""
    return round_dollars(value * probability)


def round_dollars(value_times_percent: int) -> int:
    """Turn a sum of value times percent into dollars, rounding halves up."""
    return (value_times_percent + 50) // 100
