"""Hybrid compressor: protect exact content, deduplicate, rewrite, then rank sentences."""
import re
import time

from ..semantic import facts, similarity as sem
from .rules import LEVEL_RULES

LEVELS = list(LEVEL_RULES)
DUPLICATE_THRESHOLD = {"light": None, "balanced": 0.86, "aggressive": 0.78, "caveman": 0.78}
KEEP_RATIO = {"aggressive": 0.8, "caveman": 0.7}

PROTECTED = re.compile(r'```[\s\S]*?```|`[^`\n]+`|https?://[^\s)>\]]+[^\s)>\].,;:!?]|\b[\w.+-]+@[\w-]+\.[\w.-]*\w|"[^"\n]{2,200}"')
PLACEHOLDER = re.compile(r"\x00(\d+)\x00")
SPLIT = re.compile(r"(?<=[.!?])(?<!\be\.g\.)(?<!\bi\.e\.)(?<!\bDr\.)(?<!\bMr\.)\s+(?=[A-Z0-9\"'\x00])")


def _protect(text: str):
    saved: list[str] = []

    def stash(m):
        saved.append(m.group(0))
        return f"\x00{len(saved) - 1}\x00"

    return PROTECTED.sub(stash, text.replace("\x00", "")), saved


def _restore(text: str, saved: list[str]) -> str:
    return PLACEHOLDER.sub(lambda m: saved[int(m.group(1))], text)


def _normalize(text: str) -> str:
    text = re.sub(r"[​-‍﻿]", "", text).replace("\r\n", "\n")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r" *\n *", "\n", text)
    return re.sub(r"\n{3,}", "\n\n", text).strip()


def _split(text: str) -> list[dict]:
    units = []
    for p_index, paragraph in enumerate(re.split(r"\n\s*\n", text)):
        for line in paragraph.split("\n"):
            for part in SPLIT.split(line):
                if part.strip():
                    units.append({"text": part.strip(), "para": p_index, "line": len(units)})
        # line breaks matter for lists, so remember which units ended a line
    return units


def _join(units: list[dict], source: str) -> str:
    out, previous = [], None
    for unit in units:
        if previous is not None:
            if unit["para"] != previous["para"]:
                out.append("\n\n")
            elif previous["text"] + "\n" in source:
                out.append("\n")
            else:
                out.append(" ")
        out.append(unit["text"])
        previous = unit
    return "".join(out)


def _key(sentence: str) -> str:
    return " ".join(re.findall(r"\w+", sentence.lower()))


def _signals(sentence: str) -> set[str]:
    """Details that make two similar sentences meaningfully different."""
    return set(re.findall(r"\d+(?:[.,:]\d+)*|\x00\d+\x00", sentence)) | {m.lower() for m in facts.CONSTRAINT.findall(sentence)} | {
        w for w in re.findall(r"(?<!^)\b[A-Z]\w+", sentence)
    }


def _dedupe(units: list[dict], threshold: float | None):
    kept, removed = [], []
    sim = sem.pairwise([u["text"] for u in units]) if threshold and units else None
    kept_idx: list[int] = []
    seen: set[str] = set()
    for i, unit in enumerate(units):
        key = _key(unit["text"]) + "".join(re.findall(r"\x00\d+\x00", unit["text"]))
        if key and key in seen:
            removed.append({"text": unit["text"], "reason": "exact duplicate"})
            continue
        if sim and len(sem.words(unit["text"])) >= 4 and any(
            sim(i, j) >= threshold and _signals(unit["text"]) <= _signals(units[j]["text"]) for j in kept_idx
        ):
            removed.append({"text": unit["text"], "reason": "near duplicate"})
            continue
        seen.add(key)
        kept_idx.append(i)
        kept.append(unit)
    return kept, removed


def score_sentences(sentences: list[str]) -> list[float]:
    """Importance = closeness to the document centroid + hard signals."""
    vectors = [sem.vector(s) for s in sentences]
    centroid = sum(vectors, start=sem.Counter())
    scores = []
    for i, (sentence, vec) in enumerate(zip(sentences, vectors)):
        score = sem.cosine(vec, centroid)
        if i == 0:
            score += 0.25
        if "?" in sentence:
            score += 0.35
        if re.search(r"\d|\x00", sentence):
            score += 0.4
        if facts.CONSTRAINT.search(sentence) or re.search(r"\b(?:should|need|require|important|deadline|goal|error)\w*", sentence, re.I):
            score += 0.4
        scores.append(round(score, 4))
    return scores


def _must_keep(sentence: str) -> bool:
    return bool(re.search(r"\d|\x00|\?", sentence) or facts.CONSTRAINT.search(sentence))


def _rank_and_trim(units: list[dict], ratio: float):
    if len(units) < 5:
        return units, []
    scores = score_sentences([u["text"] for u in units])
    target = max(3, round(len(units) * ratio))
    droppable = sorted((i for i, u in enumerate(units) if i and not _must_keep(u["text"])), key=scores.__getitem__)
    drop = set(droppable[: len(units) - target])
    return (
        [u for i, u in enumerate(units) if i not in drop],
        [{"text": units[i]["text"], "reason": "low importance"} for i in sorted(drop)],
    )


def _rewrite(sentence: str, rules) -> str:
    out = sentence
    for pattern, replacement in rules:
        out = pattern.sub(replacement, out)
    if out == sentence:
        return sentence
    out = re.sub(r"\s+([,.!?;:])", r"\1", re.sub(r" {2,}", " ", out)).strip(" ,")
    if not re.search(r"\w|\x00", out):
        return ""
    if sentence[0].isupper() and out[0].islower():
        out = out[0].upper() + out[1:]
    return out


def compress(text: str, level: str = "balanced") -> dict:
    if level not in LEVEL_RULES:
        raise ValueError(f"Unknown level '{level}'. Use one of: {', '.join(LEVELS)}")
    started = time.perf_counter()
    protected, saved = _protect(text)
    normalized = _normalize(protected)
    units, removed = _dedupe(_split(normalized), DUPLICATE_THRESHOLD[level])

    rewritten = []
    for unit in units:
        new = _rewrite(unit["text"], LEVEL_RULES[level])
        if new:
            rewritten.append({**unit, "text": new, "before": unit["text"]})
        else:
            removed.append({"text": unit["text"], "reason": "filler only"})
    source = normalized
    for unit in rewritten:  # keep list line breaks after rewriting
        if unit["before"] + "\n" in normalized:
            source += "\n" + unit["text"] + "\n"

    if level in KEEP_RATIO:
        rewritten, trimmed = _rank_and_trim(rewritten, KEEP_RATIO[level])
        removed += trimmed

    result = _restore(_join(rewritten, source), saved)
    return {
        "text": result,
        "level": level,
        "removed": [{**r, "text": _restore(r["text"], saved)} for r in removed],
        "compression_ms": round((time.perf_counter() - started) * 1000, 3),
    }


def evaluate(original: str, optimized: str) -> dict:
    similarity = sem.similarity(original, optimized)
    kept = facts.retention(original, optimized)
    score = round(0.5 * similarity + 0.5 * kept["score"], 4)
    if kept["score"] >= 0.98 and similarity >= 0.85:
        verdict = "safe"
    elif kept["score"] >= 0.85 and similarity >= (0.55 if sem.method().startswith("TF-IDF") else 0.7):
        verdict = "review"
    else:
        verdict = "risky"
    return {"similarity": similarity, "retention": kept, "quality_score": score, "verdict": verdict, "similarity_method": sem.method()}
