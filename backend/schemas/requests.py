from typing import Literal

from pydantic import BaseModel, Field, field_validator

Level = Literal["light", "balanced", "aggressive", "caveman"]
MAX_CHARS = 100_000


def _not_blank(value: str) -> str:
    if not value.strip():
        raise ValueError("Text cannot be empty.")
    return value


class TextIn(BaseModel):
    text: str = Field(max_length=MAX_CHARS)
    model: str = Field("gpt-4o-mini", min_length=1, max_length=80)
    _check = field_validator("text")(_not_blank)


class CompressIn(TextIn):
    level: Level = "balanced"


class AnalyzeIn(TextIn):
    optimized_text: str | None = Field(None, max_length=MAX_CHARS)


class CostIn(BaseModel):
    original_tokens: int = Field(ge=0)
    optimized_tokens: int = Field(ge=0)
    output_tokens: int = Field(0, ge=0)
    requests: int = Field(1, ge=1, le=100_000_000)
    model: str


class ChatMessage(BaseModel):
    role: Literal["system", "user", "assistant"]
    content: str = Field(max_length=MAX_CHARS)
    _check = field_validator("content")(_not_blank)


class ChatIn(BaseModel):
    provider: Literal["openai", "anthropic"] = "openai"
    model: str = Field("gpt-4o-mini", min_length=1, max_length=80)
    messages: list[ChatMessage] = Field(min_length=1, max_length=100)
    level: Level = "balanced"
    mode: Literal["optimized", "original", "compare"] = "optimized"
    max_tokens: int = Field(512, ge=1, le=8192)
    preview: bool = False  # optimize and show the outgoing request without calling the provider


class ContextIn(BaseModel):
    action: Literal["list", "create", "add", "view", "pin", "build", "delete"]
    conversation_id: int | None = None
    message_id: int | None = None
    title: str = Field("", max_length=120)
    role: Literal["system", "user", "assistant"] = "user"
    content: str = Field("", max_length=MAX_CHARS)
    pinned: bool = False
    query: str = Field("", max_length=4000)
    max_tokens: int = Field(1000, ge=50, le=200_000)
    model: str = "gpt-4o-mini"


class BenchmarkIn(TextIn):
    levels: list[Level] = Field(default=["light", "balanced", "aggressive", "caveman"], min_length=1, max_length=4)
    runs: int = Field(3, ge=1, le=10)


class Price(BaseModel):
    input: float = Field(ge=0, le=10_000)
    output: float = Field(ge=0, le=10_000)


class PricingIn(BaseModel):
    pricing: dict[str, Price] = Field(min_length=1, max_length=50)
