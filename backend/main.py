"""The FastAPI app: start-up, the error format, and each feature's routes."""

import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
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


UNEXPECTED_ERROR = {"message": "Something went wrong on the server, and nothing was saved. Try again.", "details": {}}


log = logging.getLogger("accountable")


async def _unexpected_error(request: Request, exc: Exception) -> JSONResponse:
    # A last resort for an error outside the routes, such as in a middleware.
    # Errors in the routes are answered by answer_unexpected_errors below.
    log.error("Unexpected error on %s %s", request.method, request.url.path, exc_info=exc)
    return JSONResponse(status_code=500, content=UNEXPECTED_ERROR)


# Requests that change data. A browser sends these with an Origin header.
CHANGING_METHODS = {"POST", "PUT", "PATCH", "DELETE"}


def origin_allowed(origin: str, scheme: str, host: str, cors: list[str]) -> bool:
    """Whether a request's Origin is the app's own page, or another site that
    ACCOUNTABLE_CORS_ORIGINS lets in.

    The app's own page has exactly the address the request was sent to:
    the same scheme, host name and port. Through Vite's proxy that's
    http://localhost:5173. Behind a reverse proxy with HTTPS, uvicorn takes the
    scheme from the proxy's X-Forwarded-Proto header.
    """
    origin = origin.strip().rstrip("/").lower()
    if origin in cors:
        return True
    return origin == f"{scheme}://{host}".lower()


def create_app(
    db_path: Path | None = None,
    test_mode: bool | None = None,
    allowed_hosts: list[str] | None = None,
    cors_origins: list[str] | None = None,
) -> FastAPI:
    """Build the app. The database is opened when the app starts, not here.

    allowed_hosts and cors_origins default to the settings in config.py, which
    checks them the same way; docs/security_fix.md explains them.
    """
    hosts = config.allowed_hosts() if allowed_hosts is None else config.check_hosts(allowed_hosts)
    cors = config.cors_origins() if cors_origins is None else config.check_origins(cors_origins)

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        db.init(db_path or config.db_path())
        if db.is_new():
            from backend import seed

            with db.transaction() as conn:
                seed.seed(conn)
        yield

    app = FastAPI(title="Accountable", lifespan=lifespan)
    # FastAPI's own way to register handlers: each takes only its kind of error,
    # which Starlette's add_exception_handler can't say in its types.
    app.exception_handler(RequestValidationError)(_validation_error)
    app.exception_handler(StarletteHTTPException)(_http_error)
    app.exception_handler(Exception)(_unexpected_error)

    # Starlette runs the middleware added last first, so a request meets them
    # in this order: the host check, CORS, the origin check, then the error
    # answer around the route. The security parts are in docs/security_fix.md.
    @app.middleware("http")
    async def answer_unexpected_errors(request: Request, call_next):
        # Answer in the one error format, so the page shows this message rather
        # than "the server isn't running", and the details go to the server's
        # log. Inside CORS, so a page on an allowed origin can read the answer.
        try:
            return await call_next(request)
        except Exception:
            log.exception("Unexpected error on %s %s", request.method, request.url.path)
            return JSONResponse(status_code=500, content=UNEXPECTED_ERROR)

    @app.middleware("http")
    async def refuse_other_sites(request: Request, call_next):
        # Another website's page in the same browser can send a form or a
        # script's request here. Its Origin header names that site, so refuse
        # any change that doesn't come from this app's own page.
        origin = request.headers.get("origin")
        host = request.headers.get("host", "")
        if request.method in CHANGING_METHODS and origin and not origin_allowed(origin, request.url.scheme, host, cors):
            return JSONResponse(
                status_code=403,
                content={
                    "message": "Changes can only be made from Accountable's own page.",
                    "details": {"origin": origin},
                },
            )
        return await call_next(request)

    if cors:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=cors,
            allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
            allow_headers=["Content-Type"],
            allow_credentials=False,
        )
    # A DNS-rebinding page reaches this server under its own host name, so
    # answer only to the names the app is really served under.
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=hosts)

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
