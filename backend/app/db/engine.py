from pathlib import Path

import sqlalchemy as sa
from sqlalchemy import event

from backend.app.config import get_db_path
from backend.app.db.tables import metadata

_ENGINE_CACHE: dict[Path, sa.Engine] = {}


def _configure_sqlite(dbapi_connection: object, _connection_record: object) -> None:
    cursor = dbapi_connection.cursor()  # type: ignore[attr-defined]
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.execute("PRAGMA busy_timeout=30000")
    cursor.execute("PRAGMA journal_mode=WAL")
    cursor.close()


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
