from datetime import datetime

import sqlalchemy as sa
from fastapi.testclient import TestClient

from backend import db
from backend.main import create_app

from .conftest import NOW

SPEC_ROUTES = {
    ("GET", "/api/organizations"),
    ("POST", "/api/organizations"),
    ("GET", "/api/organizations/{organization_id}"),
    ("PUT", "/api/organizations/{organization_id}"),
    ("DELETE", "/api/organizations/{organization_id}"),
    ("GET", "/api/organizations/{organization_id}/timeline"),
    ("GET", "/api/organizations/{organization_id}/delete-impact"),
    ("GET", "/api/contacts"),
    ("POST", "/api/contacts"),
    ("GET", "/api/contacts/{contact_id}"),
    ("PUT", "/api/contacts/{contact_id}"),
    ("DELETE", "/api/contacts/{contact_id}"),
    ("GET", "/api/contacts/{contact_id}/timeline"),
    ("GET", "/api/contacts/{contact_id}/delete-impact"),
    ("GET", "/api/deals"),
    ("POST", "/api/deals"),
    ("GET", "/api/deals/{deal_id}"),
    ("PUT", "/api/deals/{deal_id}"),
    ("DELETE", "/api/deals/{deal_id}"),
    ("POST", "/api/deals/{deal_id}/move"),
    ("GET", "/api/deals/{deal_id}/timeline"),
    ("GET", "/api/deals/{deal_id}/delete-impact"),
    ("POST", "/api/activities"),
    ("PUT", "/api/activities/{activity_id}"),
    ("DELETE", "/api/activities/{activity_id}"),
    ("PATCH", "/api/activities/{activity_id}/done"),
    ("GET", "/api/pipeline"),
    ("GET", "/api/dashboard"),
    ("GET", "/api/health"),
}


def routes(app) -> set[tuple[str, str]]:
    return {(method.upper(), path) for path, ops in app.openapi()["paths"].items() for method in ops}


def test_health_answers_with_the_servers_today(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "today": "2026-12-14"}


def test_every_route_in_the_spec_is_mounted():
    assert routes(create_app(test_mode=False)) == SPEC_ROUTES


def test_the_reset_route_is_only_there_in_test_mode(tmp_path):
    assert ("POST", "/api/test/reset") not in routes(create_app(test_mode=False))
    assert ("POST", "/api/test/reset") in routes(create_app(test_mode=True))
    with TestClient(create_app(db_path=tmp_path / "a.db", test_mode=False)) as client:
        assert client.post("/api/test/reset").status_code == 404
    with TestClient(create_app(db_path=tmp_path / "b.db", test_mode=True)) as client:
        client.post("/api/organizations", json={"name": "Added"})
        assert client.post("/api/test/reset").json() == {"status": "ok"}
        names = [o["name"] for o in client.get("/api/organizations").json()]
        assert "Added" not in names and len(names) == 15


def test_a_new_database_is_seeded_on_start(tmp_path):
    with TestClient(create_app(db_path=tmp_path / "new.db", test_mode=False)) as client:
        assert len(client.get("/api/organizations").json()) == 15
        assert len(client.get("/api/deals").json()) == 40


def test_an_existing_database_isnt_touched(tmp_path):
    path = tmp_path / "existing.db"
    db.init(path)
    with db.transaction() as conn:
        conn.execute(sa.insert(db.organizations).values(name="Mine", created_at=NOW, updated_at=NOW))
    db.engine().dispose()
    with TestClient(create_app(db_path=path, test_mode=False)) as client:
        assert [o["name"] for o in client.get("/api/organizations").json()] == ["Mine"]


def test_the_error_format(client, conn, make):
    org = make.org()
    make.contact(org, name="Jane Doe", email="jane@acme.com")
    deal = make.deal(org, make.contact(org))
    conn.commit()

    bad = client.post("/api/contacts", json={"name": "", "email": "nope"})
    assert bad.status_code == 422
    assert bad.json() == {
        "message": "Some fields need fixing.",
        "fields": {
            "name": "Enter a name",
            "email": "Enter an email address such as jane@acme.com",
            "organization_id": "Pick an organization",
        },
    }

    duplicate = client.post("/api/contacts", json={"name": "J", "email": "JANE@acme.com", "organization_id": org})
    assert duplicate.status_code == 409
    assert set(duplicate.json()) == {"message", "details"}
    assert duplicate.json()["message"] == "Jane Doe already uses this email."

    client.post(f"/api/deals/{deal}/move", json={"stage": "qualified", "index": 0})
    entry = client.get(f"/api/deals/{deal}/timeline").json()[0]
    refused = client.delete(f"/api/activities/{entry['id']}")
    assert refused.status_code == 403
    assert set(refused.json()) == {"message", "details"}

    missing = client.get("/api/deals/9999")
    assert missing.status_code == 404
    assert missing.json()["message"] == "That deal doesn't exist."


def test_dates_and_times_are_iso_strings(client, conn, make):
    make.activity(contact_id=make.contact(make.org()), occurred_at=datetime(2026, 12, 9, 15, 45))
    conn.commit()
    entry = client.get("/api/dashboard").json()["recent"][0]
    assert entry["occurred_at"] == "2026-12-09T15:45:00"
