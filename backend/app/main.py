from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.app.config import get_cors_origins
from backend.app.db.engine import dispose_engines, ensure_tables, get_engine
from backend.app.db.seed import seed_if_empty
from backend.app.routers.activities import router as activities_router
from backend.app.routers.contacts import router as contacts_router
from backend.app.routers.dashboard import router as dashboard_router
from backend.app.routers.deals import router as deals_router
from backend.app.routers.organizations import router as organizations_router


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncGenerator[None, None]:
    engine = get_engine()
    ensure_tables(engine)
    seed_if_empty(engine)
    try:
        yield
    finally:
        dispose_engines()


app = FastAPI(title="Accountable API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_cors_origins(),
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)

app.include_router(dashboard_router)
app.include_router(organizations_router)
app.include_router(contacts_router)
app.include_router(deals_router)
app.include_router(activities_router)


@app.get("/api/health")
def health() -> dict[str, str]:
    """Return readiness status for startup checks."""
    return {"status": "ok"}
