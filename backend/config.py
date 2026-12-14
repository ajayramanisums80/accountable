"""Settings from the environment."""

import os
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_DB = "data/accountable.db"


def db_path() -> Path:
    """The database file, from ACCOUNTABLE_DB. Its folder is created if missing."""
    path = Path(os.environ.get("ACCOUNTABLE_DB") or DEFAULT_DB)
    if not path.is_absolute():
        path = ROOT / path
    path.parent.mkdir(parents=True, exist_ok=True)
    return path


# The host names the backend answers to when nothing else is set. See docs/security_fix.md.
LOCAL_HOSTS = ["localhost", "127.0.0.1"]


def _list(name: str) -> list[str]:
    """A comma-separated environment variable as a list, without blanks or spaces."""
    return [part.strip() for part in os.environ.get(name, "").split(",") if part.strip()]


def check_hosts(hosts: list[str]) -> list[str]:
    """The host names, lower case, refusing ones that would weaken the host check.

    Allowed: a name such as crm.example.com, or a wildcard for its subdomains
    such as *.example.com. Refused: a bare *, which would answer to any name
    and undo the DNS-rebinding protection, and anything with a scheme, port or path.
    """
    checked = []
    for host in hosts:
        name = host.strip().lower()
        if name == "*":
            raise ValueError(
                "ACCOUNTABLE_ALLOWED_HOSTS can't be *, which would answer to any host name. "
                "List each name, such as crm.example.com, or its subdomains, such as *.example.com."
            )
        bare = name[2:] if name.startswith("*.") else name
        if not bare or any(ch in bare for ch in "*:/ "):
            raise ValueError(
                f"ACCOUNTABLE_ALLOWED_HOSTS takes host names only, such as crm.example.com or *.example.com, "
                f"without https:// or a port. This one isn't: {host}"
            )
        if name not in checked:
            checked.append(name)
    return checked


def check_origins(origins: list[str]) -> list[str]:
    """Full origins, lower case, without a trailing slash: scheme, name and any port, nothing else."""
    checked = []
    for origin in origins:
        value = origin.strip().rstrip("/").lower()
        parts = urlsplit(value)
        if value == "*" or parts.scheme not in ("http", "https") or not parts.hostname or parts.path or "*" in value:
            raise ValueError(
                "ACCOUNTABLE_CORS_ORIGINS takes full origins such as https://crm.example.com, "
                f"with no path and no wildcards. This one isn't: {origin}"
            )
        if value not in checked:
            checked.append(value)
    return checked


def allowed_hosts() -> list[str]:
    """The host names the backend answers to: the local ones, plus ACCOUNTABLE_ALLOWED_HOSTS,
    such as crm.example.com when the app is published under its own domain name."""
    return check_hosts(LOCAL_HOSTS + _list("ACCOUNTABLE_ALLOWED_HOSTS"))


def cors_origins() -> list[str]:
    """Other sites allowed to call the API from a browser, from ACCOUNTABLE_CORS_ORIGINS,
    such as https://crm.example.com. Empty by default: the frontend calls the API
    through its own origin, so no other site needs to."""
    return check_origins(_list("ACCOUNTABLE_CORS_ORIGINS"))


def test_mode() -> bool:
    """True when ACCOUNTABLE_TEST=1, which adds the reset route for the end-to-end tests."""
    return os.environ.get("ACCOUNTABLE_TEST") == "1"
