"""Today and now. The only place in the backend that reads the system time.

Tests and the seed fix the time with set_clock().
"""

from datetime import date, datetime

_fixed: datetime | None = None


def now() -> datetime:
    """The current local time, to the second."""
    current = _fixed if _fixed is not None else datetime.now()
    return current.replace(microsecond=0)


def today() -> date:
    return now().date()


def set_clock(moment: datetime | None) -> None:
    """Fix the clock at a moment, or pass None to go back to the real time."""
    global _fixed
    _fixed = moment


def fixed() -> datetime | None:
    """The moment the clock is fixed at, or None, so callers can put it back."""
    return _fixed
