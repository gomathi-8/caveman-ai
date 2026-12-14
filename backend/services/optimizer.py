"""One pipeline used by the compressor, the gateway and the benchmark."""
import time

from ..database.db import session_scope
from ..engines.compression import engine
from ..engines.tokenization.counter import count_tokens
from ..models.tables import RequestLog
from .pricing import cost


def optimize(text: str, level: str, model: str) -> dict:
    started = time.perf_counter()
    result = engine.compress(text, level)
    before, method = count_tokens(text, model)
    after, _ = count_tokens(result["text"], model)
    if after >= before:  # never hand back something that costs more
        result["text"], result["removed"], after = text, [], before
    quality = engine.evaluate(text, result["text"])
    cost_before, cost_after = cost(before, model), cost(after, model)
    return {
        **result,
        **quality,
        "model": model,
        "token_method": method,
        "original_tokens": before,
        "optimized_tokens": after,
        "tokens_saved": before - after,
        "reduction_percent": round((before - after) / before * 100, 2) if before else 0.0,
        "cost_before": cost_before,
        "cost_after": cost_after,
        "cost_saved": None if cost_before is None else round(cost_before - cost_after, 10),
        "latency_ms": round((time.perf_counter() - started) * 1000, 3),
    }


def log_event(source: str, level: str, model: str, before: int, after: int, latency_ms: float, similarity: float) -> None:
    saved = cost(before - after, model) or 0.0
    with session_scope() as db:
        db.add(RequestLog(source=source, level=level, model=model, original_tokens=before, optimized_tokens=after,
                          saved_cost=saved, latency_ms=latency_ms, similarity=similarity))
