"""Field rules with user-facing messages, and the errors features raise.

A request body is a FormIn, and each field's rule goes in its type, such as
`name: Annotated[str, required_text("Enter a name")]`.

main.py turns these into the one error format for the API:
- 422: {"message", "fields": {field: message}}
- 403, 404, 409: {"message", "details"}
"""

import re
from collections.abc import Callable
from datetime import date
from typing import Annotated, Any

from fastapi import HTTPException
from pydantic import BaseModel, BeforeValidator, ConfigDict, model_validator


class FormIn(BaseModel):
    """A request body whose fields each say what's wrong in their own words.

    A missing required field counts as empty, so its rule answers with its own
    message, such as "Enter a name", rather than a generic "Field required".
    """

    model_config = ConfigDict(validate_default=True)

    @model_validator(mode="before")
    @classmethod
    def _missing_fields_are_empty(cls, data: Any) -> Any:
        if not isinstance(data, dict):
            return data
        missing = {name: None for name, field in cls.model_fields.items() if field.is_required()}
        return missing | data


def required_text(message: str) -> BeforeValidator:
    """A required text field that is trimmed, refused with `message` when blank."""

    def check(value: Any) -> str:
        if not isinstance(value, str) or not value.strip():
            raise ValueError(message)
        return value.strip()

    return BeforeValidator(check)


def _optional_text(value: Any) -> Any:
    if value is None:
        return None
    if isinstance(value, str):
        return value.strip() or None
    return value


OptionalText = Annotated[str | None, BeforeValidator(_optional_text)]


def required_id(message: str) -> BeforeValidator:
    """A required link to another record, refused with `message` when empty."""

    def check(value: Any) -> int:
        if value is None or value == "" or isinstance(value, bool) or not isinstance(value, (int, str)):
            raise ValueError(message)
        try:
            return int(value)
        except ValueError:
            raise ValueError(message) from None

    return BeforeValidator(check)


def _optional_id(value: Any) -> Any:
    return None if value in (None, "") else value


OptionalId = Annotated[int | None, BeforeValidator(_optional_id)]


def required_date(message: str) -> BeforeValidator:
    """A required date, refused with `message` when empty."""

    def check(value: Any) -> date:
        if isinstance(value, date):
            return value
        if not isinstance(value, str) or not value.strip():
            raise ValueError(message)
        try:
            return date.fromisoformat(value.strip())
        except ValueError:
            raise ValueError("Enter a date such as Dec 14, 2026") from None

    return BeforeValidator(check)


def _optional_date(value: Any) -> Any:
    if value in (None, ""):
        return None
    if isinstance(value, str):
        try:
            return date.fromisoformat(value.strip())
        except ValueError:
            raise ValueError("Enter a date such as Dec 14, 2026") from None
    return value


OptionalDate = Annotated[date | None, BeforeValidator(_optional_date)]


def _whole_number_check(message: str, low: int, high: int | None, too_high: str | None) -> Callable[[Any], int]:
    def check(value: Any) -> int:
        if isinstance(value, bool) or value is None or value == "":
            raise ValueError(message)
        if isinstance(value, float):
            if not value.is_integer():
                raise ValueError(message)
            value = int(value)
        if isinstance(value, str):
            if not re.fullmatch(r"\s*\d+\s*", value):
                raise ValueError(message)
            value = int(value)
        if not isinstance(value, int) or value < low:
            raise ValueError(message)
        if high is not None and value > high:
            raise ValueError(too_high or message)
        return value

    return check


def whole_number(message: str, low: int = 0, high: int | None = None, too_high: str | None = None) -> BeforeValidator:
    """A whole number from low to high, refused with `message` otherwise, or `too_high` when over high."""
    return BeforeValidator(_whole_number_check(message, low, high, too_high))


def optional_whole_number(message: str, low: int = 0, high: int | None = None) -> BeforeValidator:
    """Like whole_number, but empty is allowed and gives None."""
    inner = _whole_number_check(message, low, high, None)

    def check(value: Any) -> int | None:
        return None if value is None or value == "" else inner(value)

    return BeforeValidator(check)


def field_error(field: str, message: str) -> HTTPException:
    """A 422 for one field, for checks that need the database."""
    return HTTPException(422, detail={"message": "Some fields need fixing.", "fields": {field: message}})


def not_found(what: str) -> HTTPException:
    return HTTPException(404, detail={"message": f"That {what} doesn't exist."})


def conflict(message: str, details: dict) -> HTTPException:
    return HTTPException(409, detail={"message": message, "details": details})


def forbidden(message: str, details: dict | None = None) -> HTTPException:
    return HTTPException(403, detail={"message": message, "details": details or {}})
