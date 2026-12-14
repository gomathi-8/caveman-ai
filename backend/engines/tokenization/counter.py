"""Token counting. Exact for OpenAI models through tiktoken, labelled estimate otherwise."""
import re
from functools import lru_cache

_WORDISH = re.compile(r"\w+|[^\w\s]", re.UNICODE)


@lru_cache(maxsize=4)
def _encoding(name: str):
    try:
        import tiktoken

        return tiktoken.get_encoding(name)
    except Exception:  # not installed, or first-run download blocked
        return None


def _encoding_name(model: str) -> str:
    return "cl100k_base" if model.startswith(("gpt-4-", "gpt-3.5")) or model == "gpt-4" else "o200k_base"


def count_tokens(text: str, model: str = "gpt-4o-mini") -> tuple[int, str]:
    """Return (token_count, method)."""
    if not text:
        return 0, "empty"
    enc = _encoding(_encoding_name(model))
    if enc is None:
        pieces = _WORDISH.findall(text)
        return sum(max(1, (len(p) + 3) // 4) for p in pieces), "heuristic estimate (tiktoken unavailable)"
    n = len(enc.encode(text, disallowed_special=()))
    if model.startswith(("gpt-", "o1", "o3", "o4")):
        return n, f"tiktoken {enc.name}"
    return n, f"approximation with tiktoken {enc.name} (not this model's tokenizer)"
