"""Settings from the environment."""

import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_DB = "data/accountable.db"


def db_path() -> Path:
    """The database file, from ACCOUNTABLE_DB. Its folder is created if missing."""
    path = Path(os.environ.get("ACCOUNTABLE_DB") or DEFAULT_DB)
    if not path.is_absolute():
        path = ROOT / path
    path.parent.mkdir(parents=True, exist_ok=True)
    return path


def test_mode() -> bool:
    """True when ACCOUNTABLE_TEST=1, which adds the reset route for the end-to-end tests."""
    return os.environ.get("ACCOUNTABLE_TEST") == "1"
