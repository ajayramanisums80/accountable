import datetime as dt
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.app import main as main_module
from backend.app.db.engine import dispose_engines, ensure_tables, get_engine


@pytest.fixture
def empty_client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_empty.db"
    monkeypatch.setenv("ACCOUNTABLE_DB_PATH", str(db_file))
    monkeypatch.setattr(main_module, "seed_if_empty", lambda _engine: False)
    dispose_engines()
    with TestClient(main_module.app) as client:
        yield client
    dispose_engines()


@pytest.fixture
def seeded_client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_seeded.db"
    monkeypatch.setenv("ACCOUNTABLE_DB_PATH", str(db_file))
    dispose_engines()
    with TestClient(main_module.app) as client:
        yield client, get_engine(db_file)
    dispose_engines()


@pytest.fixture
def today_date() -> dt.date:
    return dt.date.today()
