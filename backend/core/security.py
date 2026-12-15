import secrets

from fastapi import HTTPException, Request

from .config import settings


def require_key(request: Request) -> None:
    """Only the costly or admin actions call this. Everything else stays public."""
    if not settings.app_api_key:
        return
    given = request.headers.get("x-api-key", "")
    if not secrets.compare_digest(given.encode(), settings.app_api_key.encode()):
        raise HTTPException(401, "This action needs the access password. Enter it in Settings.")
