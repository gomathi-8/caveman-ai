import logging
import secrets
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .api.routes import router
from .core.config import settings
from .database.db import init_db

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("caveman")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(title="Caveman AI", version="1.0.0", lifespan=lifespan)


@app.middleware("http")
async def guard_and_log(request: Request, call_next):
    started = time.perf_counter()
    path = request.url.path
    if settings.app_api_key and path.startswith("/api") and path != "/api/health" and request.method != "OPTIONS":
        given = request.headers.get("x-api-key", "")
        if not secrets.compare_digest(given.encode(), settings.app_api_key.encode()):
            return JSONResponse({"detail": "Missing or wrong API key. Add it in Settings."}, 401)
    try:
        response = await call_next(request)
    except Exception:
        log.exception("Unhandled error on %s", path)
        response = JSONResponse({"detail": "The server hit an unexpected error. Check the backend log."}, 500)
    log.info("%s %s -> %s %.1fms", request.method, path, response.status_code, (time.perf_counter() - started) * 1000)
    return response


app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins, allow_methods=["*"], allow_headers=["*"])
app.include_router(router)
