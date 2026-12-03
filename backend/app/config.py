import os
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_DB_PATH = PROJECT_ROOT / "data" / "accountable.db"


def get_db_path() -> Path:
    """Resolve the SQLite database file path from ACCOUNTABLE_DB_PATH or default."""
    raw = os.environ.get("ACCOUNTABLE_DB_PATH", "").strip()
    if raw:
        path = Path(raw)
        return path if path.is_absolute() else (PROJECT_ROOT / path).resolve()
    return DEFAULT_DB_PATH


def get_cors_origins() -> list[str]:
    """Return allowed local origins for Vite dev and E2E servers."""
    frontend_port = os.environ.get("ACCOUNTABLE_FRONTEND_PORT", "5173").strip() or "5173"
    origins = {
        "http://127.0.0.1:5173",
        "http://localhost:5173",
        f"http://127.0.0.1:{frontend_port}",
        f"http://localhost:{frontend_port}",
    }
    return sorted(origins)
