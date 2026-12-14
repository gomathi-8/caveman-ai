"""Context memory: store turns, spot repeats and outdated facts, build a budgeted context."""
import hashlib
import re

from sqlalchemy import delete, select

from ..core.cache import cache
from ..database.db import session_scope
from ..engines.compression import engine
from ..engines.semantic import similarity as sem
from ..engines.tokenization.counter import count_tokens
from ..models.tables import Conversation, Message

RECENT = 4


class NotFound(Exception):
    pass


def _require(db, conversation_id):
    conv = db.get(Conversation, conversation_id) if conversation_id else None
    if not conv:
        raise NotFound("Conversation not found.")
    return conv


def list_conversations() -> list[dict]:
    with session_scope() as db:
        rows = db.scalars(select(Conversation).order_by(Conversation.id.desc())).all()
        return [{"id": c.id, "title": c.title, "created_at": c.created_at.isoformat()} for c in rows]


def create(title: str) -> dict:
    with session_scope() as db:
        conv = Conversation(title=title.strip() or "Untitled conversation")
        db.add(conv)
        db.flush()
        return {"id": conv.id, "title": conv.title}


def add_message(conversation_id: int, role: str, content: str, pinned: bool) -> None:
    with session_scope() as db:
        _require(db, conversation_id)
        db.add(Message(conversation_id=conversation_id, role=role, content=content, pinned=pinned))


def toggle_pin(conversation_id: int, message_id: int) -> None:
    with session_scope() as db:
        msg = db.get(Message, message_id)
        if not msg or msg.conversation_id != conversation_id:
            raise NotFound("Message not found.")
        msg.pinned = not msg.pinned


def remove(conversation_id: int) -> None:
    with session_scope() as db:
        conv = _require(db, conversation_id)
        db.execute(delete(Message).where(Message.conversation_id == conversation_id))
        db.delete(conv)


def _topic(text: str) -> set[str]:
    return {w for w in sem.words(text) if not re.search(r"\d", w) and w not in {"now", "changed", "instead", "new", "moved", "updated"}}


def analyse(conversation_id: int, model: str) -> list[dict]:
    """Label every stored message: important, repeated, or outdated by a later one."""
    with session_scope() as db:
        _require(db, conversation_id)
        rows = db.scalars(select(Message).where(Message.conversation_id == conversation_id).order_by(Message.id)).all()
    scores = engine.score_sentences([m.content for m in rows]) if rows else []
    out = []
    for i, m in enumerate(rows):
        repeated_by = outdated_by = None
        for later in rows[i + 1 :]:
            if later.role != m.role:
                continue
            a, b = _topic(m.content), _topic(later.content)
            overlap = len(a & b) / len(a | b) if a | b else 0
            values_a, values_b = (set(re.findall(r"\d+(?:[.,:]\d+)*", x)) for x in (m.content, later.content))
            if values_a and values_b and values_a != values_b and overlap >= 0.5:
                outdated_by = later.id
            elif values_a == values_b and sem.cosine(sem.vector(m.content), sem.vector(later.content)) >= 0.85:
                repeated_by = later.id
        out.append({"id": m.id, "role": m.role, "content": m.content, "pinned": m.pinned,
                    "tokens": count_tokens(m.content, model)[0], "importance": scores[i],
                    "repeated_by": repeated_by, "outdated_by": outdated_by})
    return out


def build(conversation_id: int, query: str, max_tokens: int, model: str) -> dict:
    """Priority: pinned, recent turns, turns relevant to the query, then a summary of the rest."""
    messages = analyse(conversation_id, model)
    state = repr(([(m["id"], m["pinned"], m["content"]) for m in messages], query, max_tokens, model))
    key = f"ctx:{conversation_id}:{hashlib.sha256(state.encode()).hexdigest()}"
    if hit := cache.get(key):
        return {**hit, "cached": True}

    live = [m for m in messages if not (m["repeated_by"] or m["outdated_by"]) or m["pinned"]]
    chosen: dict[int, str] = {}
    used = 0

    def take(m, reason):
        nonlocal used
        if m["id"] not in chosen and used + m["tokens"] <= max_tokens:
            chosen[m["id"]] = reason
            used += m["tokens"]

    for m in live:
        if m["pinned"]:
            take(m, "pinned")
    for m in reversed(live[-RECENT:]):
        take(m, "recent")
    if query.strip():
        q = sem.vector(query)
        ranked = sorted(live, key=lambda m: sem.cosine(q, sem.vector(m["content"])), reverse=True)
        for m in ranked[:5]:
            if sem.cosine(q, sem.vector(m["content"])) > 0.15:
                take(m, "relevant to query")

    summary = ""
    rest = [m for m in live if m["id"] not in chosen]
    if rest:
        joined = "\n".join(f"{m['role']}: {m['content']}" for m in rest)
        lines = engine.compress(joined, "aggressive")["text"].split("\n")
        scores = engine.score_sentences(lines)
        keep: set[int] = set()
        for i in sorted(range(len(lines)), key=scores.__getitem__, reverse=True):
            candidate = "Earlier context:\n" + "\n".join(lines[j] for j in sorted(keep | {i}))
            if used + count_tokens(candidate, model)[0] <= max_tokens:
                keep.add(i)
        if keep:
            summary = "Earlier context:\n" + "\n".join(lines[j] for j in sorted(keep))
            used += count_tokens(summary, model)[0]

    context = ([{"role": "system", "content": summary, "reason": "extractive summary"}] if summary else []) + [
        {"role": m["role"], "content": m["content"], "reason": chosen[m["id"]]} for m in messages if m["id"] in chosen
    ]
    result = {
        "context": context,
        "tokens_used": used,
        "tokens_stored": sum(m["tokens"] for m in messages),
        "max_tokens": max_tokens,
        "dropped_repeated": sum(1 for m in messages if m["repeated_by"] and not m["pinned"]),
        "dropped_outdated": sum(1 for m in messages if m["outdated_by"] and not m["pinned"]),
        "pinned_left_out": sum(1 for m in messages if m["pinned"] and m["id"] not in chosen),
    }
    cache.set(key, result)
    return {**result, "cached": False}
