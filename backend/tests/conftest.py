"""A fresh database per test, a fixed clock, a TestClient and small record builders."""

from datetime import date, datetime

import pytest
import sqlalchemy as sa
from fastapi import HTTPException
from fastapi.testclient import TestClient

from backend import clock, db, deals
from backend.main import create_app

NOW = datetime(2026, 12, 14, 10, 0)
TODAY = NOW.date()


@pytest.fixture(autouse=True)
def fixed_clock():
    clock.set_clock(NOW)
    yield
    clock.set_clock(None)


@pytest.fixture
def db_path(tmp_path):
    path = tmp_path / "test.db"
    db.init(path)
    yield path
    db.engine().dispose()


@pytest.fixture
def conn(db_path):
    with db.engine().begin() as connection:
        yield connection


@pytest.fixture
def client(db_path):
    with TestClient(create_app(db_path=db_path, test_mode=False), base_url="http://localhost") as test_client:
        yield test_client


class Make:
    """Small builders for records, written straight to the tables except deals,
    which go through deals.create so they get positions and the stage rules."""

    def __init__(self, conn):
        self.conn = conn
        self._n = 0

    def _next(self) -> int:
        self._n += 1
        return self._n

    def org(self, name: str | None = None, **values) -> int:
        stamp = {"created_at": NOW, "updated_at": NOW}
        values = {"name": name or f"Org {self._next()}", **stamp, **values}
        return self.conn.execute(
            sa.insert(db.organizations).values(**values).returning(db.organizations.c.id)
        ).scalar_one()

    def contact(self, org_id: int | None, name: str | None = None, status: str = "lead", **values) -> int:
        n = self._next()
        email = values.pop("email", f"person{n}@example.com")
        row = {
            "name": name or f"Person {n}",
            "email": email,
            "email_lower": email.lower(),
            "organization_id": org_id,
            "status": status,
            "created_at": NOW,
            "updated_at": NOW,
            **values,
        }
        return self.conn.execute(sa.insert(db.contacts).values(**row).returning(db.contacts.c.id)).scalar_one()

    def deal(
        self,
        org_id: int,
        contact_id: int,
        name: str | None = None,
        stage: str = "new",
        value: int = 1000,
        close_date: date = date(2027, 1, 15),
        **typed,
    ) -> int:
        data = deals.DealIn(
            name=name or f"Deal {self._next()}",
            organization_id=org_id,
            main_contact_id=contact_id,
            stage=stage,
            value=value,
            close_date=close_date,
            **typed,
        )
        return deals.create(self.conn, data)["id"]

    def activity(
        self,
        contact_id: int | None = None,
        deal_id: int | None = None,
        kind: str = "note",
        occurred_at: datetime = datetime(2026, 12, 10, 9, 0),
        description: str = "Talked",
        **values,
    ) -> int:
        row = {
            "kind": kind,
            "description": description,
            "occurred_at": occurred_at,
            "contact_id": contact_id,
            "deal_id": deal_id,
            "done": False,
            "created_at": NOW,
            "updated_at": NOW,
            **values,
        }
        return self.conn.execute(sa.insert(db.activities).values(**row).returning(db.activities.c.id)).scalar_one()


@pytest.fixture
def make(conn):
    return Make(conn)


def deal_row(conn, deal_id: int) -> dict:
    return dict(conn.execute(sa.select(db.deals).where(db.deals.c.id == deal_id)).mappings().one())


def contact_row(conn, contact_id: int) -> dict:
    return dict(conn.execute(sa.select(db.contacts).where(db.contacts.c.id == contact_id)).mappings().one())


def activity_rows(conn, **where) -> list[dict]:
    query = sa.select(db.activities).order_by(db.activities.c.id)
    for column, value in where.items():
        query = query.where(db.activities.c[column] == value)
    return [dict(r._mapping) for r in conn.execute(query)]


def error_detail(exc: pytest.ExceptionInfo[HTTPException]) -> dict:
    """An error's detail. The features always give it as a dict (validation.py),
    though Starlette types it as text."""
    detail = exc.value.detail
    assert isinstance(detail, dict)
    return detail
