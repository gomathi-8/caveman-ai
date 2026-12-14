"""Information retention: which checkable facts survived compression."""
import re

PATTERNS = {
    "url": re.compile(r"https?://[^\s)>\]]+[^\s)>\].,;:!?]"),
    "email": re.compile(r"\b[\w.+-]+@[\w-]+\.[\w.-]*\w"),
    "number": re.compile(r"(?<![\w.])[$₹€£]?\d+(?:[.,:/-]\d+)*%?"),
    "code": re.compile(r"```[\s\S]*?```|`[^`\n]+`"),
    "quote": re.compile(r'"[^"\n]{2,200}"'),
    "name": re.compile(r"(?<![.!?]\s)(?<!^)(?<!\n)\b(?:[A-Z][a-z]+[A-Z]\w*|[A-Z]{2,}\w*|[A-Z][a-z]{2,})\b"),
}
CONSTRAINT = re.compile(r"\b(?:not|never|no|only|must|without|except|unless|cannot|can't|don't|won't|shouldn't|mustn't)\b", re.I)
IGNORE_NAMES = {"Please", "Also", "Thank", "Thanks", "Hello", "Basically", "Actually", "However", "Additionally", "Furthermore", "Moreover", "The", "This", "That", "And", "But", "Could", "Would", "Can", "Kindly"}


def extract(text: str) -> dict[str, set[str]]:
    found = {kind: set(p.findall(text)) for kind, p in PATTERNS.items()}
    found["name"] -= IGNORE_NAMES
    found["constraint"] = {m.lower() for m in CONSTRAINT.findall(text)}
    return found


def retention(original: str, optimized: str) -> dict:
    before, after_text = extract(original), optimized.lower()
    after = extract(optimized)
    total, kept, missing = 0, 0, []
    for kind, values in before.items():
        for value in sorted(values):
            total += 1
            present = value in after["constraint"] if kind == "constraint" else value.lower() in after_text
            if present:
                kept += 1
            else:
                missing.append({"type": kind, "value": value})
    return {"score": round(kept / total, 4) if total else 1.0, "total": total, "kept": kept, "missing": missing[:25]}
