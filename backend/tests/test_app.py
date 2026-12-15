from datetime import datetime

import pytest
import sqlalchemy as sa
from fastapi.testclient import TestClient

from backend import config, db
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
    with TestClient(create_app(db_path=tmp_path / "a.db", test_mode=False), base_url="http://localhost") as client:
        assert client.post("/api/test/reset").status_code == 404
    with TestClient(create_app(db_path=tmp_path / "b.db", test_mode=True), base_url="http://localhost") as client:
        client.post("/api/organizations", json={"name": "Added"})
        assert client.post("/api/test/reset").json() == {"status": "ok"}
        names = [o["name"] for o in client.get("/api/organizations").json()]
        assert "Added" not in names and len(names) == 15


def test_a_new_database_is_seeded_on_start(tmp_path):
    with TestClient(create_app(db_path=tmp_path / "new.db", test_mode=False), base_url="http://localhost") as client:
        assert len(client.get("/api/organizations").json()) == 15
        assert len(client.get("/api/deals").json()) == 40


def test_an_existing_database_isnt_touched(tmp_path):
    path = tmp_path / "existing.db"
    db.init(path)
    with db.transaction() as conn:
        conn.execute(sa.insert(db.organizations).values(name="Mine", created_at=NOW, updated_at=NOW))
    db.engine().dispose()
    with TestClient(create_app(db_path=path, test_mode=False), base_url="http://localhost") as client:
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


# Errors the app didn't expect, and the security checks (docs/security_fix.md)

# What Vite's proxy sends for the app's own page at http://localhost:5173.
OWN_PAGE = {"host": "localhost:5173", "origin": "http://localhost:5173"}


def boom_app(tmp_path, **settings):
    app = create_app(db_path=tmp_path / "boom.db", test_mode=False, **settings)

    @app.get("/api/boom")
    def boom() -> dict:
        raise RuntimeError("a bug")

    return app


def test_an_unexpected_error_answers_in_the_error_format(tmp_path, caplog):
    with TestClient(boom_app(tmp_path), base_url="http://localhost", raise_server_exceptions=False) as client:
        response = client.get("/api/boom")
    assert response.status_code == 500
    assert response.headers["content-type"] == "application/json"
    assert response.json() == {
        "message": "Something went wrong on the server, and nothing was saved. Try again.",
        "details": {},
    }
    # The details go to the log, once, and never to the page.
    logged = [r for r in caplog.records if r.name == "accountable"]
    assert len(logged) == 1 and "a bug" in str(logged[0].exc_info[1])
    assert "a bug" not in response.text


def test_an_unexpected_error_keeps_its_cors_headers(tmp_path):
    app = boom_app(tmp_path, allowed_hosts=["api.example.com"], cors_origins=["https://crm.example.com"])
    with TestClient(app, base_url="https://api.example.com", raise_server_exceptions=False) as client:
        response = client.get("/api/boom", headers={"origin": "https://crm.example.com"})
    assert response.status_code == 500
    assert response.headers["access-control-allow-origin"] == "https://crm.example.com"
    assert response.json()["message"].startswith("Something went wrong")


def test_only_the_apps_own_host_names_are_answered(client):
    assert client.get("/api/health").status_code == 200
    assert client.get("/api/health", headers={"host": "127.0.0.1:8000"}).status_code == 200
    assert client.get("/api/health", headers={"host": "localhost:5173"}).status_code == 200
    # A DNS-rebinding page reaches the server under its own name.
    rebound = client.get("/api/organizations", headers={"host": "attacker.example:8000"})
    assert rebound.status_code == 400
    assert rebound.text == "Invalid host header"


def test_the_allowed_hosts_and_cors_origins_come_from_the_environment(monkeypatch):
    monkeypatch.delenv("ACCOUNTABLE_ALLOWED_HOSTS", raising=False)
    monkeypatch.delenv("ACCOUNTABLE_CORS_ORIGINS", raising=False)
    assert config.allowed_hosts() == ["localhost", "127.0.0.1"]
    assert config.cors_origins() == []
    monkeypatch.setenv("ACCOUNTABLE_ALLOWED_HOSTS", " CRM.example.com, localhost ,, *.example.org")
    monkeypatch.setenv("ACCOUNTABLE_CORS_ORIGINS", "https://crm.example.com/, HTTPS://App.example.com:8443")
    assert config.allowed_hosts() == ["localhost", "127.0.0.1", "crm.example.com", "*.example.org"]
    assert config.cors_origins() == ["https://crm.example.com", "https://app.example.com:8443"]


@pytest.mark.parametrize(
    "value",
    ["*", "https://crm.example.com", "crm.example.com:443", "crm.example.com/", "*crm.example.com", "a.*.example.com"],
)
def test_host_settings_that_would_weaken_the_check_are_refused(monkeypatch, value):
    monkeypatch.setenv("ACCOUNTABLE_ALLOWED_HOSTS", value)
    with pytest.raises(ValueError, match="ACCOUNTABLE_ALLOWED_HOSTS"):
        config.allowed_hosts()
    with pytest.raises(ValueError, match="ACCOUNTABLE_ALLOWED_HOSTS"):
        create_app(test_mode=False, allowed_hosts=[value])


@pytest.mark.parametrize(
    "value", ["*", "crm.example.com", "https://*.example.com", "https://crm.example.com/app", "ftp://crm.example.com"]
)
def test_cors_settings_that_arent_exact_origins_are_refused(monkeypatch, value):
    monkeypatch.setenv("ACCOUNTABLE_CORS_ORIGINS", value)
    with pytest.raises(ValueError, match="ACCOUNTABLE_CORS_ORIGINS"):
        config.cors_origins()


def test_a_published_domain_is_answered_once_it_is_allowed(tmp_path):
    app = create_app(db_path=tmp_path / "fqdn.db", test_mode=False, allowed_hosts=["localhost", "crm.example.com"])
    with TestClient(app, base_url="https://crm.example.com") as client:
        assert client.get("/api/health").status_code == 200
        added = client.post("/api/organizations", json={"name": "Here"}, headers={"origin": "https://crm.example.com"})
        assert added.status_code == 201
        assert client.get("/api/health", headers={"host": "other.example.com"}).status_code == 400


def test_a_wildcard_allows_subdomains_for_both_checks(tmp_path):
    app = create_app(db_path=tmp_path / "wild.db", test_mode=False, allowed_hosts=["localhost", "*.example.com"])
    with TestClient(app, base_url="https://sales.example.com") as client:
        assert client.get("/api/health").status_code == 200
        saved = client.post("/api/organizations", json={"name": "W"}, headers={"origin": "https://sales.example.com"})
        assert saved.status_code == 201
        assert client.get("/api/health", headers={"host": "example.com"}).status_code == 400
        assert client.get("/api/health", headers={"host": "sales.example.net"}).status_code == 400


def test_changes_from_another_website_are_refused(client):
    evil = client.post("/api/organizations", json={"name": "Planted"}, headers={"origin": "https://attacker.example"})
    assert evil.status_code == 403
    assert evil.json()["message"] == "Changes can only be made from Accountable's own page."
    assert client.delete("/api/organizations/1", headers={"origin": "null"}).status_code == 403
    assert "Planted" not in [o["name"] for o in client.get("/api/organizations").json()]
    # The app's own page, through the dev server's proxy, and tools that send no Origin.
    assert client.post("/api/organizations", json={"name": "Mine"}, headers=OWN_PAGE).status_code == 201
    assert client.post("/api/organizations", json={"name": "Scripted"}).status_code == 201


def test_another_port_or_scheme_is_another_site(client, tmp_path):
    # Another program's page on this computer is a different origin.
    other_port = client.post(
        "/api/organizations", json={"name": "X"}, headers={**OWN_PAGE, "origin": "http://localhost:3000"}
    )
    assert other_port.status_code == 403
    other_name = client.post(
        "/api/organizations", json={"name": "X"}, headers={**OWN_PAGE, "origin": "http://127.0.0.1:5173"}
    )
    assert other_name.status_code == 403
    # A plain-HTTP page on the published domain isn't the HTTPS app.
    app = create_app(db_path=tmp_path / "tls.db", test_mode=False, allowed_hosts=["localhost", "crm.example.com"])
    with TestClient(app, base_url="https://crm.example.com") as published:
        insecure = published.post(
            "/api/organizations", json={"name": "X"}, headers={"origin": "http://crm.example.com"}
        )
        assert insecure.status_code == 403


def test_no_cors_headers_unless_an_origin_is_allowed(client):
    preflight = {"origin": "https://attacker.example", "access-control-request-method": "POST"}
    response = client.options("/api/organizations", headers=preflight)
    assert "access-control-allow-origin" not in response.headers
    read = client.get("/api/organizations", headers={"origin": "https://attacker.example"})
    assert "access-control-allow-origin" not in read.headers


def test_an_allowed_cors_origin_can_call_the_api(tmp_path):
    app = create_app(
        db_path=tmp_path / "cors.db",
        test_mode=False,
        allowed_hosts=["localhost", "api.example.com"],
        cors_origins=["https://crm.example.com"],
    )
    with TestClient(app, base_url="https://api.example.com") as client:
        allowed = {
            "origin": "https://crm.example.com",
            "access-control-request-method": "POST",
            "access-control-request-headers": "content-type",
        }
        preflight = client.options("/api/organizations", headers=allowed)
        assert preflight.status_code == 200
        assert preflight.headers["access-control-allow-origin"] == "https://crm.example.com"
        added = client.post("/api/organizations", json={"name": "Cross"}, headers={"origin": "https://crm.example.com"})
        assert added.status_code == 201
        assert added.headers["access-control-allow-origin"] == "https://crm.example.com"

        other = {**allowed, "origin": "https://attacker.example"}
        assert "access-control-allow-origin" not in client.options("/api/organizations", headers=other).headers
        refused = client.post("/api/organizations", json={"name": "No"}, headers={"origin": "https://attacker.example"})
        assert refused.status_code == 403


def test_a_body_that_isnt_an_object_is_refused_in_the_error_format(client):
    response = client.post("/api/organizations", json=["Acme"])
    assert response.status_code == 422
    assert response.json()["message"] == "Some fields need fixing."
    assert list(response.json()["fields"]) == ["body"]
