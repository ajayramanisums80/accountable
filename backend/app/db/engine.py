import sqlite3
from pathlib import Path
from typing import Protocol

import sqlalchemy as sa
from sqlalchemy import event

from backend.app.config import get_db_path
from backend.app.db.tables import metadata

_ENGINE_CACHE: dict[Path, sa.Engine] = {}


def _configure_sqlite(dbapi_connection: object, _connection_record: object) -> None:
    if not isinstance(dbapi_connection, sqlite3.Connection):
        return
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.execute("PRAGMA busy_timeout=30000")
    cursor.execute("PRAGMA journal_mode=WAL")
    cursor.close()


class _InsertResult(Protocol):
    @property
    def inserted_primary_key(self) -> tuple[object, ...] | None: ...


def require_inserted_id(result: _InsertResult) -> int:
    """Return the integer primary key from a SQLAlchemy insert result."""
    pk = result.inserted_primary_key
    if pk is None or not pk:
        raise RuntimeError("Insert did not return a primary key.")
    first = pk[0]
    if not isinstance(first, int):
        raise RuntimeError("Inserted primary key must be an integer.")
    return first


def create_db_engine(db_path: Path | None = None) -> sa.Engine:
    """Create a SQLAlchemy Core Engine configured for local SQLite."""
    resolved = (db_path or get_db_path()).resolve()
    resolved.parent.mkdir(parents=True, exist_ok=True)
    engine = sa.create_engine(
        f"sqlite:///{resolved}",
        connect_args={"timeout": 30, "check_same_thread": False},
        future=True,
    )
    event.listen(engine, "connect", _configure_sqlite)
    return engine


def get_engine(db_path: Path | None = None) -> sa.Engine:
    """Return a cached Engine for the resolved database path."""
    resolved = (db_path or get_db_path()).resolve()
    engine = _ENGINE_CACHE.get(resolved)
    if engine is None:
        engine = create_db_engine(resolved)
        _ENGINE_CACHE[resolved] = engine
    return engine


def ensure_tables(engine: sa.Engine) -> None:
    """Create all SQLAlchemy Core tables and indexes if absent."""
    metadata.create_all(engine)


def dispose_engines() -> None:
    """Dispose cached engines cleanly on shutdown or test teardown."""
    for engine in _ENGINE_CACHE.values():
        engine.dispose()
    _ENGINE_CACHE.clear()
