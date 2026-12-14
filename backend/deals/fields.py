"""Deals: the stage constants, the request models and the figures for one deal."""

from datetime import date
from typing import Annotated, Any

from pydantic import BaseModel, BeforeValidator, ConfigDict

from backend import clock, db
from backend.validation import optional_whole_number, required_date, required_id, required_text, whole_number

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


class DealIn(BaseModel):
    model_config = ConfigDict(validate_default=True)

    name: required_text("Enter a name") = None  # type: ignore[valid-type]
    organization_id: required_id("Pick an organization") = None  # type: ignore[valid-type]
    main_contact_id: required_id("Pick a main contact") = None  # type: ignore[valid-type]
    stage: Annotated[str, BeforeValidator(_check_stage)] = None  # type: ignore[assignment]
    value: whole_number(  # type: ignore[valid-type]
        "Enter a whole number of dollars, such as 12500", 0, MAX_VALUE, "Enter a value up to $1,000,000,000,000"
    ) = None
    probability: optional_whole_number("Enter a whole percentage from 0 to 100", 0, 100) = None  # type: ignore[valid-type]
    close_date: required_date("Enter a close date") = None  # type: ignore[valid-type]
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
