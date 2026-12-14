"""Semantic similarity: sentence-transformers when available, TF-IDF cosine otherwise."""
import math
import re
from collections import Counter
from functools import lru_cache

from ...core.config import settings

_WORD = re.compile(r"[a-z0-9']+")
STOP = set("a an the is are was were be been being of to in on at for and or but with as by it this that these those i you he she we they my your our their me us them".split())


def words(text: str) -> list[str]:
    return [w for w in _WORD.findall(text.lower()) if w not in STOP]


def _stem(w: str) -> str:
    for suffix in ("ing", "ed", "es", "s"):
        if len(w) > len(suffix) + 3 and w.endswith(suffix):
            return w[: -len(suffix)]
    return w


def vector(text: str) -> Counter:
    return Counter(_stem(w) for w in words(text))


def cosine(a: Counter, b: Counter) -> float:
    if not a or not b:
        return 1.0 if a == b else 0.0
    dot = sum(v * b.get(k, 0) for k, v in a.items())
    norm = math.sqrt(sum(v * v for v in a.values())) * math.sqrt(sum(v * v for v in b.values()))
    return dot / norm


@lru_cache(maxsize=1)
def _model():
    if not settings.use_neural:
        return None
    try:
        from sentence_transformers import SentenceTransformer

        return SentenceTransformer("all-MiniLM-L6-v2")
    except Exception:
        return None


def method() -> str:
    return "sentence-transformers all-MiniLM-L6-v2" if _model() else "TF-IDF cosine (lexical fallback)"


def _chunks(text: str, size: int = 120) -> list[str]:
    parts = text.split()
    return [" ".join(parts[i : i + size]) for i in range(0, len(parts), size)] or [""]


def similarity(a: str, b: str) -> float:
    model = _model()
    if model is None:
        return round(max(0.0, min(1.0, cosine(vector(a), vector(b)))), 4)
    # MiniLM truncates long input, so embed in chunks and average
    ea = model.encode(_chunks(a), normalize_embeddings=True).mean(axis=0)
    eb = model.encode(_chunks(b), normalize_embeddings=True).mean(axis=0)
    denom = float((ea @ ea) ** 0.5 * (eb @ eb) ** 0.5) or 1.0
    return round(max(0.0, min(1.0, float(ea @ eb) / denom)), 4)


def pairwise(sentences: list[str]):
    """Return f(i, j) giving the similarity of two sentences."""
    model = _model()
    if model is None:
        vecs = [vector(s) for s in sentences]
        return lambda i, j: cosine(vecs[i], vecs[j])
    emb = model.encode(sentences, normalize_embeddings=True)
    return lambda i, j: float(emb[i] @ emb[j])
