"""The FastAPI app: start-up, the error format, and each feature's routes."""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from backend import activities, clock, config, contacts, dashboard, db, deals, organizations


def _field_errors(exc: RequestValidationError) -> dict[str, str]:
    fields: dict[str, str] = {}
    for err in exc.errors():
        parts = [str(p) for p in err.get("loc", ()) if p not in ("body", "query", "path")]
        key = ".".join(parts) or "body"
        message = str(err.get("msg", ""))
        if message.startswith("Value error, "):
            message = message[len("Value error, ") :]
        elif err.get("type") == "missing":
            message = "This field is required"
        fields.setdefault(key, message)
    return fields


async def _validation_error(request: Request, exc: RequestValidationError) -> JSONResponse:
    return JSONResponse(status_code=422, content={"message": "Some fields need fixing.", "fields": _field_errors(exc)})


async def _http_error(request: Request, exc: StarletteHTTPException) -> JSONResponse:
    detail = exc.detail
    if isinstance(detail, dict):
        content = {"message": detail.get("message", ""), "details": detail.get("details", {})}
        if "fields" in detail:
            content["fields"] = detail["fields"]
    else:
        content = {"message": str(detail), "details": {}}
    return JSONResponse(status_code=exc.status_code, content=content, headers=getattr(exc, "headers", None))


def create_app(db_path: Path | None = None, test_mode: bool | None = None) -> FastAPI:
    """Build the app. The database is opened when the app starts, not here."""

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        db.init(db_path or config.db_path())
        if db.is_new():
            from backend import seed

            with db.transaction() as conn:
                seed.seed(conn)
        yield

    app = FastAPI(title="Accountable", lifespan=lifespan)
    app.add_exception_handler(RequestValidationError, _validation_error)
    app.add_exception_handler(StarletteHTTPException, _http_error)

    for feature in (organizations, contacts, deals, activities, dashboard):
        app.include_router(feature.router)

    @app.get("/api/health")
    def health() -> dict:
        return {"status": "ok", "today": clock.today().isoformat()}

    if config.test_mode() if test_mode is None else test_mode:
        from backend import testing

        app.include_router(testing.router)

    return app


app = create_app()
