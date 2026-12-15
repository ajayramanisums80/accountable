"""The database: the engine, connection settings and every table.

All tables live here, so the whole data model is in one place. Features read
each other's data through these tables, never by importing each other.
"""

import json
from contextlib import contextmanager
from pathlib import Path

import sqlalchemy as sa
from sqlalchemy import event
from sqlalchemy.engine import Connection, Engine

from backend.config import ROOT

# The stages a deal can be in, in board order. They come from
# shared/stages.json, the same file the frontend reads, so the two can't drift.
STAGES: list[dict] = json.loads((ROOT / "shared" / "stages.json").read_text())
STAGE_KEYS = [s["key"] for s in STAGES]
STAGE_NAMES = {s["key"]: s["name"] for s in STAGES}
USUAL_PROBABILITY = {s["key"]: s["probability"] for s in STAGES}
OPEN_STAGES = [s["key"] for s in STAGES if s["open"]]
CLOSED_STAGES = [s["key"] for s in STAGES if not s["open"]]

CONTACT_STATUSES = ["lead", "qualified", "customer"]

metadata = sa.MetaData()

organizations = sa.Table(
    "organizations",
    metadata,
    sa.Column("id", sa.Integer, primary_key=True),
    sa.Column("name", sa.String(200), nullable=False),
    sa.Column("website", sa.String(300)),
    sa.Column("industry", sa.String(100)),
    sa.Column("notes", sa.Text),
    sa.Column("created_at", sa.DateTime, nullable=False),
    sa.Column("updated_at", sa.DateTime, nullable=False),
)

contacts = sa.Table(
    "contacts",
    metadata,
    sa.Column("id", sa.Integer, primary_key=True),
    sa.Column("name", sa.String(200), nullable=False),
    sa.Column("email", sa.String(320), nullable=False),
    sa.Column("email_lower", sa.String(320), nullable=False),
    sa.Column("phone", sa.String(50)),
    sa.Column("job_title", sa.String(200)),
    sa.Column("organization_id", sa.Integer, sa.ForeignKey("organizations.id", ondelete="SET NULL")),
    sa.Column("status", sa.String(20), nullable=False),
    sa.Column("created_at", sa.DateTime, nullable=False),
    sa.Column("updated_at", sa.DateTime, nullable=False),
    sa.Index("ix_contacts_email_lower", "email_lower", unique=True),
)

deals = sa.Table(
    "deals",
    metadata,
    sa.Column("id", sa.Integer, primary_key=True),
    sa.Column("name", sa.String(200), nullable=False),
    sa.Column("organization_id", sa.Integer, sa.ForeignKey("organizations.id", ondelete="SET NULL")),
    sa.Column("main_contact_id", sa.Integer, sa.ForeignKey("contacts.id", ondelete="SET NULL")),
    sa.Column("stage", sa.String(20), nullable=False),
    sa.Column("value", sa.Integer, nullable=False),
    sa.Column("probability", sa.Integer, nullable=False),
    sa.Column("close_date", sa.Date, nullable=False),
    sa.Column("position", sa.Integer, nullable=False),
    sa.Column("created_at", sa.DateTime, nullable=False),
    sa.Column("updated_at", sa.DateTime, nullable=False),
)

activities = sa.Table(
    "activities",
    metadata,
    sa.Column("id", sa.Integer, primary_key=True),
    sa.Column("kind", sa.String(20), nullable=False),
    sa.Column("description", sa.Text, nullable=False),
    sa.Column("occurred_at", sa.DateTime, nullable=False),
    sa.Column("follow_up_date", sa.Date),
    sa.Column("done", sa.Boolean, nullable=False, default=False),
    sa.Column("contact_id", sa.Integer, sa.ForeignKey("contacts.id", ondelete="SET NULL")),
    sa.Column("deal_id", sa.Integer, sa.ForeignKey("deals.id", ondelete="SET NULL")),
    sa.Column("from_stage", sa.String(20)),
    sa.Column("to_stage", sa.String(20)),
    sa.Column("created_at", sa.DateTime, nullable=False),
    sa.Column("updated_at", sa.DateTime, nullable=False),
)
activities.append_constraint(
    sa.CheckConstraint(
        sa.or_(activities.c.contact_id.is_not(None), activities.c.deal_id.is_not(None)),
        name="ck_activities_has_link",
    )
)

_engine: Engine | None = None
_is_new = False


def _on_connect(dbapi_connection, connection_record) -> None:
    # The one piece of raw SQL in the app: SQLAlchemy Core has no construct to
    # switch on SQLite's foreign keys. Postgres won't need it.
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


def make_engine(path: Path) -> Engine:
    engine = sa.create_engine(
        f"sqlite:///{path}",
        # Wait up to 10 seconds for another writer, such as npm run seed,
        # instead of failing with "database is locked".
        connect_args={"timeout": 10, "check_same_thread": False},
    )
    event.listen(engine, "connect", _on_connect)
    return engine


def init(path: Path) -> Engine:
    """Open the database at `path`, creating the file and tables if needed."""
    global _engine, _is_new
    if _engine is not None:
        _engine.dispose()
    _is_new = not path.exists() or path.stat().st_size == 0
    _engine = make_engine(path)
    metadata.create_all(_engine)
    return _engine


def is_new() -> bool:
    """Whether init() just created the database file."""
    return _is_new


def engine() -> Engine:
    if _engine is None:
        raise RuntimeError("The database isn't open. Call db.init() first.")
    return _engine


@contextmanager
def transaction():
    """A connection in one transaction, committed at the end or rolled back on error."""
    with engine().begin() as conn:
        yield conn


def row_dict(row: sa.Row | None) -> dict | None:
    return None if row is None else dict(row._mapping)


def clear_all(conn: Connection) -> None:
    """Delete every row, children first."""
    for table in (activities, deals, contacts, organizations):
        conn.execute(sa.delete(table))
