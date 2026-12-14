"""Model prices in USD per 1M tokens. Editable in Settings; defaults are examples."""
from ..database.db import session_scope
from ..models.tables import AppSetting

DEFAULT_PRICING = {
    "gpt-4o-mini": {"input": 0.15, "output": 0.60},
    "gpt-4o": {"input": 2.50, "output": 10.00},
    "gpt-4.1-mini": {"input": 0.40, "output": 1.60},
    "claude-haiku-5-5": {"input": 1.00, "output": 5.00},
    "claude-sonnet-5-5": {"input": 3.00, "output": 15.00},
}


def get_pricing() -> dict:
    with session_scope() as db:
        row = db.get(AppSetting, "pricing")
        return row.value if row else dict(DEFAULT_PRICING)


def set_pricing(pricing: dict) -> dict:
    with session_scope() as db:
        row = db.get(AppSetting, "pricing")
        if row:
            row.value = pricing
        else:
            db.add(AppSetting(key="pricing", value=pricing))
    return pricing


def cost(tokens: int, model: str, kind: str = "input") -> float | None:
    price = get_pricing().get(model)
    return None if price is None else round(tokens * price[kind] / 1_000_000, 10)
