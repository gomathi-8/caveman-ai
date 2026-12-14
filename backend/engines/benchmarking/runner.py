import statistics

from ...services.optimizer import optimize


def run(text: str, levels: list[str], model: str, runs: int) -> list[dict]:
    rows = []
    for level in levels:
        results = [optimize(text, level, model) for _ in range(runs)]
        last = results[-1]
        rows.append({
            "level": level,
            "original_tokens": last["original_tokens"],
            "optimized_tokens": last["optimized_tokens"],
            "tokens_saved": last["tokens_saved"],
            "reduction_percent": last["reduction_percent"],
            "compression_ms": round(statistics.median(r["compression_ms"] for r in results), 3),
            "latency_ms": round(statistics.median(r["latency_ms"] for r in results), 3),
            "similarity": last["similarity"],
            "retention": last["retention"]["score"],
            "quality_score": last["quality_score"],
            "verdict": last["verdict"],
            "cost_saved": last["cost_saved"],
            "text": last["text"],
        })
    return rows


def recommend(rows: list[dict]) -> str | None:
    """Largest saving among results that passed the quality check."""
    safe = [r for r in rows if r["verdict"] == "safe" and r["tokens_saved"] > 0]
    return max(safe, key=lambda r: r["tokens_saved"])["level"] if safe else None
