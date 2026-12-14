"""Rewrite rules, grouped by the lowest compression level that applies them."""
import re


def _compile(pairs):
    return [(re.compile(p, re.I), r) for p, r in pairs]


BALANCED = _compile([
    (r"\bI would (?:really )?(?:like|love) (?:for )?you to\s+", ""),
    (r"\bI (?:want|need) you to\s+", ""),
    (r"\b(?:could|can|would|will) you (?:please |kindly )?(?=\w)", ""),
    (r"\b(?:please|kindly)\b[ ]?", ""),
    (r"\b(?:thank you|thanks)(?: (?:so|very) much)?(?: in advance)?(?: for your (?:help|time|assistance))?[.!]?", ""),
    (r"(?:\b(?:hello|hi|hey)(?: there)?[,!]?\s*)?\bI hope (?:this message finds you well|you(?: are|'re) doing well)[.!]?", ""),
    (r"\bin order to\b", "to"),
    (r"\bdue to the fact that\b", "because"),
    (r"\bin spite of the fact that\b", "although"),
    (r"\bat this (?:point|moment) in time\b", "now"),
    (r"\bin the event that\b", "if"),
    (r"\bfor the purpose of\b", "for"),
    (r"\bwith regards? to\b", "about"),
    (r"\ba (?:large|great) number of\b", "many"),
    (r"\bis able to\b", "can"),
    (r"\bare able to\b", "can"),
    (r"\bmake sure (?:that )?", "ensure "),
    (r"\bit is (?:important|worth) (?:to note|noting) that\s+", ""),
    (r"\bas (?:I )?(?:mentioned|said|stated) (?:earlier|before|above|previously),?\s*", ""),
    (r"\bneedless to say,?\s*", ""),
])

AGGRESSIVE = _compile([
    (r"\b(?:basically|actually|really|very|simply|literally|definitely|totally|quite|essentially)\b[ ]?", ""),
    (r"\bjust\b[ ]?", ""),
    (r"\b(?:I think|I believe|I guess|in my opinion),?\s*(?:that )?", ""),
    (r"\b(?:kind|sort) of\b[ ]?", ""),
    (r"\b(?:additionally|furthermore|moreover),\s*", ""),
    (r"\bas well as\b", "and"),
])

CAVEMAN = _compile([
    (r"\b(?:a|an|the)\b[ ]", ""),
    (r"\bthat (?=(?:you|it|we|they|the)\b)", ""),
])

LEVEL_RULES = {
    "light": [],
    "balanced": BALANCED,
    "aggressive": BALANCED + AGGRESSIVE,
    "caveman": BALANCED + AGGRESSIVE + CAVEMAN,
}
