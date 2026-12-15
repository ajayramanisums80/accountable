from datetime import date, datetime

import pytest
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
from sqlalchemy.exc import IntegrityError
from sqlalchemy.schema import CreateIndex, CreateTable

from backend import db

NOW = datetime(2026, 12, 14, 10, 0)


@pytest.fixture
def conn(tmp_path):
    db.init(tmp_path / "test.db")
    with db.engine().connect() as connection:
        yield connection
    db.engine().dispose()


def stamps():
    return {"created_at": NOW, "updated_at": NOW}


def test_an_activity_needs_a_contact_or_a_deal(conn):
    with pytest.raises(IntegrityError):
        conn.execute(
            sa.insert(db.activities).values(kind="note", description="Orphan", occurred_at=NOW, done=False, **stamps())
        )


def test_foreign_keys_are_on(conn):
    with pytest.raises(IntegrityError):
        conn.execute(
            sa.insert(db.deals).values(
                name="Ghost",
                organization_id=999,
                stage="new",
                value=100,
                probability=10,
                close_date=date(2027, 1, 1),
                position=0,
                **stamps(),
            )
        )


def test_two_contacts_cant_share_an_email_in_different_case(conn):
    conn.execute(
        sa.insert(db.contacts).values(
            name="Jane", email="Jane@Acme.com", email_lower="jane@acme.com", status="lead", **stamps()
        )
    )
    with pytest.raises(IntegrityError):
        conn.execute(
            sa.insert(db.contacts).values(
                name="J", email="JANE@acme.com", email_lower="jane@acme.com", status="lead", **stamps()
            )
        )


def test_deleting_an_organization_unlinks_rather_than_deletes(conn):
    org = conn.execute(
        sa.insert(db.organizations).values(name="Acme", **stamps()).returning(db.organizations.c.id)
    ).scalar_one()
    conn.execute(
        sa.insert(db.contacts).values(
            name="Jane", email="j@a.com", email_lower="j@a.com", status="lead", organization_id=org, **stamps()
        )
    )
    conn.execute(sa.delete(db.organizations).where(db.organizations.c.id == org))
    assert conn.execute(sa.select(db.contacts.c.organization_id)).scalar_one() is None


def test_every_table_compiles_for_postgres():
    dialect = postgresql.dialect()
    for table in db.metadata.sorted_tables:
        assert str(CreateTable(table).compile(dialect=dialect))
        for index in table.indexes:
            assert str(CreateIndex(index).compile(dialect=dialect))


def test_is_new_tells_a_new_file_from_an_existing_one(tmp_path):
    path = tmp_path / "fresh.db"
    db.init(path)
    assert db.is_new()
    db.init(path)
    assert not db.is_new()
    db.engine().dispose()
