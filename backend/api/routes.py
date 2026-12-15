import time
from datetime import timedelta

from fastapi import APIRouter, HTTPException, Request
from sqlalchemy import func, select

from ..core.cache import cache
from ..core.config import settings
from ..core.security import require_key
from ..database.db import engine as db_engine, session_scope
from ..engines.benchmarking import runner
from ..engines.semantic import similarity as sem
from ..engines.tokenization.counter import count_tokens
from ..models.tables import BenchmarkRun, RequestLog, now
from ..schemas.requests import AnalyzeIn, BenchmarkIn, ChatIn, CompressIn, ContextIn, CostIn, PricingIn
from ..services import memory
from ..services.optimizer import log_event, optimize
from ..services.pricing import cost, get_pricing, set_pricing
from ..services.providers import PROVIDERS, ProviderError

router = APIRouter(prefix="/api")


@router.get("/health")
def health():
    return {
        "status": "ok",
        "database": db_engine.dialect.name,
        "cache": cache.backend,
        "similarity": sem.method(),
        "tokenizer": count_tokens("hello", "gpt-4o-mini")[1],
        "providers": {name: bool(p.key()) for name, p in PROVIDERS.items()},
        "auth_required": bool(settings.app_api_key),
    }


@router.post("/compress")
def compress(body: CompressIn):
    result = optimize(body.text, body.level, body.model)
    log_event("compress", body.level, body.model, result["original_tokens"], result["optimized_tokens"],
              result["latency_ms"], result["similarity"])
    return result


@router.post("/analyze-tokens")
def analyze_tokens(body: AnalyzeIn):
    before, method = count_tokens(body.text, body.model)
    out = {"model": body.model, "token_method": method, "original_tokens": before,
           "characters": len(body.text), "words": len(body.text.split())}
    if body.optimized_text is not None:
        after = count_tokens(body.optimized_text, body.model)[0]
        out |= {"optimized_tokens": after, "tokens_saved": before - after,
                "reduction_percent": round((before - after) / before * 100, 2)}
    return out


@router.post("/estimate-cost")
def estimate_cost(body: CostIn):
    if body.model not in get_pricing():
        raise HTTPException(404, f"No price saved for '{body.model}'. Add it in Settings.")
    output = cost(body.output_tokens, body.model, "output")
    before = (cost(body.original_tokens, body.model) + output) * body.requests
    after = (cost(body.optimized_tokens, body.model) + output) * body.requests
    return {"model": body.model, "cost_before": round(before, 8), "cost_after": round(after, 8),
            "savings": round(before - after, 8), "note": "Estimate from your saved prices, not provider billing."}


def _optimize_messages(messages: list[dict], level: str, model: str):
    """System prompts stay untouched: they usually hold exact instructions."""
    out, stats = [], {"original_tokens": 0, "optimized_tokens": 0, "similarity": [], "warnings": []}
    for index, m in enumerate(messages):
        if m["role"] == "system":
            tokens = count_tokens(m["content"], model)[0]
            out.append(m)
            stats["original_tokens"] += tokens
            stats["optimized_tokens"] += tokens
            continue
        r = optimize(m["content"], level, model)
        out.append({"role": m["role"], "content": r["text"] or m["content"]})
        stats["original_tokens"] += r["original_tokens"]
        stats["optimized_tokens"] += r["optimized_tokens"]
        stats["similarity"].append(r["similarity"])
        if r["verdict"] == "risky":
            stats["warnings"].append(f"Message {index + 1} may have lost information.")
    values = stats.pop("similarity")
    stats["similarity"] = round(sum(values) / len(values), 4) if values else 1.0
    return out, stats


def _call(provider, model, messages, max_tokens):
    started = time.perf_counter()
    reply = provider.chat(model, messages, max_tokens)
    return {**reply, "latency_ms": round((time.perf_counter() - started) * 1000, 1)}


@router.post("/gateway/chat")
def gateway_chat(body: ChatIn, request: Request):
    if not body.preview:  # preview never calls the provider, so it stays public
        require_key(request)
    provider = PROVIDERS[body.provider]
    original = [m.model_dump() for m in body.messages]
    started = time.perf_counter()
    optimized, stats = _optimize_messages(original, body.level, body.model)
    stats["optimization_ms"] = round((time.perf_counter() - started) * 1000, 3)
    out = {"provider": body.provider, "model": body.model, "mode": body.mode, "stats": stats,
           "outgoing": original if body.mode == "original" else optimized, "responses": {}}
    if body.preview:
        return {**out, "preview": True}
    try:
        if body.mode in ("original", "compare"):
            out["responses"]["original"] = _call(provider, body.model, original, body.max_tokens)
        if body.mode in ("optimized", "compare"):
            out["responses"]["optimized"] = _call(provider, body.model, optimized, body.max_tokens)
    except ProviderError as exc:
        raise HTTPException(exc.status, exc.message)
    if "optimized" in out["responses"]:  # only requests that really used the optimized prompt count as savings
        log_event("gateway", body.level, body.model, stats["original_tokens"], stats["optimized_tokens"],
                  stats["optimization_ms"] + out["responses"]["optimized"]["latency_ms"], stats["similarity"])
    return out


@router.post("/context/manage")
def context_manage(body: ContextIn):
    cid = body.conversation_id
    try:
        match body.action:
            case "list":
                return {"conversations": memory.list_conversations()}
            case "create":
                return memory.create(body.title)
            case "add":
                if not body.content.strip():
                    raise HTTPException(422, "Message cannot be empty.")
                memory.add_message(cid, body.role, body.content.strip(), body.pinned)
            case "pin":
                memory.toggle_pin(cid, body.message_id)
            case "build":
                return memory.build(cid, body.query, body.max_tokens, body.model)
            case "delete":
                memory.remove(cid)
                return {"deleted": cid}
        return {"messages": memory.analyse(cid, body.model)}
    except memory.NotFound as exc:
        raise HTTPException(404, str(exc))


@router.post("/benchmark")
def benchmark(body: BenchmarkIn):
    rows = runner.run(body.text, body.levels, body.model, body.runs)
    report = {"model": body.model, "runs": body.runs, "rows": rows, "recommended": runner.recommend(rows),
              "similarity_method": sem.method(), "created_at": now().isoformat()}
    with session_scope() as db:
        db.add(BenchmarkRun(report=report))
    return report


@router.get("/benchmark/history")
def benchmark_history():
    with session_scope() as db:
        rows = db.scalars(select(BenchmarkRun).order_by(BenchmarkRun.id.desc()).limit(10)).all()
        return {"reports": [{"id": r.id, **r.report} for r in rows]}


@router.get("/dashboard/metrics")
def dashboard_metrics():
    with session_scope() as db:
        count, original, optimized, saved, latency, similarity = db.execute(select(
            func.count(RequestLog.id), func.sum(RequestLog.original_tokens), func.sum(RequestLog.optimized_tokens),
            func.sum(RequestLog.saved_cost), func.avg(RequestLog.latency_ms), func.avg(RequestLog.similarity))).one()
        recent = db.scalars(select(RequestLog).order_by(RequestLog.id.desc()).limit(8)).all()
        window = db.scalars(select(RequestLog).where(RequestLog.created_at >= now() - timedelta(days=14))).all()
    original, optimized = original or 0, optimized or 0
    daily: dict[str, dict] = {}
    for r in sorted(window, key=lambda r: r.id):
        day = daily.setdefault(r.created_at.strftime("%d %b"), {"original": 0, "optimized": 0})
        day["original"] += r.original_tokens
        day["optimized"] += r.optimized_tokens
    return {
        "requests": count, "original_tokens": original, "optimized_tokens": optimized,
        "tokens_saved": original - optimized, "cost_saved": round(saved or 0, 8),
        "compression_percent": round((original - optimized) / original * 100, 2) if original else 0,
        "avg_latency_ms": round(latency or 0, 2), "avg_similarity": round(similarity or 0, 4),
        "daily": [{"day": k, **v} for k, v in daily.items()],
        "recent": [{"id": r.id, "source": r.source, "level": r.level, "model": r.model,
                    "original_tokens": r.original_tokens, "optimized_tokens": r.optimized_tokens,
                    "created_at": r.created_at.strftime("%d %b %H:%M UTC")} for r in recent],
    }


@router.get("/settings/pricing")
def read_pricing():
    return {"pricing": get_pricing()}


@router.put("/settings/pricing")
def write_pricing(body: PricingIn, request: Request):
    require_key(request)
    return {"pricing": set_pricing({k: v.model_dump() for k, v in body.pricing.items()})}
