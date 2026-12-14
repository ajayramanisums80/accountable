"""Field rules with user-facing messages, and the errors features raise.

main.py turns these into the one error format for the API:
- 422: {"message", "fields": {field: message}}
- 403, 404, 409: {"message", "details"}
"""

import re
from datetime import date
from typing import Annotated, Any

from fastapi import HTTPException
from pydantic import BeforeValidator


def _required_text(message: str):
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


def required_text(message: str):
    """A required text field that is trimmed, refused with `message` when blank."""
    return Annotated[str, _required_text(message)]


OptionalText = Annotated[str | None, BeforeValidator(_optional_text)]


def _required_id(message: str):
    def check(value: Any) -> int:
        if value is None or value == "":
            raise ValueError(message)
        if isinstance(value, bool) or not isinstance(value, (int, str)):
            raise ValueError(message)
        try:
            return int(value)
        except ValueError:
            raise ValueError(message) from None

    return BeforeValidator(check)


def required_id(message: str):
    """A required link to another record, refused with `message` when empty."""
    return Annotated[int, _required_id(message)]


def _optional_id(value: Any) -> Any:
    return None if value in (None, "") else value


OptionalId = Annotated[int | None, BeforeValidator(_optional_id)]


def _required_date(message: str):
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


def required_date(message: str):
    return Annotated[date, _required_date(message)]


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


def _whole_number(message: str, low: int, high: int | None, too_high: str | None = None):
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

    return BeforeValidator(check)


def whole_number(message: str, low: int = 0, high: int | None = None, too_high: str | None = None):
    """A whole number from low to high, refused with `message` otherwise, or `too_high` when over high."""
    return Annotated[int, _whole_number(message, low, high, too_high)]


def optional_whole_number(message: str, low: int = 0, high: int | None = None):
    """Like whole_number, but empty is allowed and gives None."""
    inner = _whole_number(message, low, high).func

    def check(value: Any) -> int | None:
        return None if value is None or value == "" else inner(value)

    return Annotated[int | None, BeforeValidator(check)]


def field_error(field: str, message: str) -> HTTPException:
    """A 422 for one field, for checks that need the database."""
    return HTTPException(422, detail={"message": "Some fields need fixing.", "fields": {field: message}})


def not_found(what: str) -> HTTPException:
    return HTTPException(404, detail={"message": f"That {what} doesn't exist."})


def conflict(message: str, details: dict) -> HTTPException:
    return HTTPException(409, detail={"message": message, "details": details})


def forbidden(message: str, details: dict | None = None) -> HTTPException:
    return HTTPException(403, detail={"message": message, "details": details or {}})
