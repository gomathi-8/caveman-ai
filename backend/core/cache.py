"""Redis cache with an in-process fallback so the app runs without Redis."""
import json
import logging
import time

from .config import settings

log = logging.getLogger("caveman.cache")


class Cache:
    def __init__(self) -> None:
        self._memory: dict[str, tuple[float, str]] = {}
        self._redis = None
        if settings.redis_url:
            try:
                import redis

                client = redis.from_url(settings.redis_url, decode_responses=True, socket_timeout=2)
                client.ping()
                self._redis = client
            except Exception as exc:  # fall back, but say so
                log.warning("Redis unavailable, using memory cache: %s", type(exc).__name__)

    @property
    def backend(self) -> str:
        return "redis" if self._redis else "memory"

    def get(self, key: str):
        if self._redis:
            try:
                raw = self._redis.get(key)
                return json.loads(raw) if raw else None
            except Exception:
                return None
        item = self._memory.get(key)
        if not item or item[0] < time.time():
            self._memory.pop(key, None)
            return None
        return json.loads(item[1])

    def set(self, key: str, value, ttl: int = 300) -> None:
        raw = json.dumps(value)
        if self._redis:
            try:
                self._redis.setex(key, ttl, raw)
            except Exception:
                pass
            return
        if len(self._memory) > 500:
            self._memory.clear()
        self._memory[key] = (time.time() + ttl, raw)


cache = Cache()
