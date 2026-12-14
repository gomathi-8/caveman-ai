"""Provider adapters. Add a provider by writing one class and registering it."""
import httpx

from ..core.config import settings


class ProviderError(Exception):
    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status, self.message = status, message


class Provider:
    name = key_env = ""

    def key(self) -> str:
        raise NotImplementedError

    def request(self, model, messages, max_tokens) -> tuple[str, dict, dict]:
        raise NotImplementedError

    def parse(self, data: dict) -> dict:
        raise NotImplementedError

    def chat(self, model: str, messages: list[dict], max_tokens: int) -> dict:
        if not self.key():
            raise ProviderError(503, f"{self.name} is not configured. Add {self.key_env} to .env and restart the backend.")
        url, headers, body = self.request(model, messages, max_tokens)
        try:
            response = httpx.post(url, headers=headers, json=body, timeout=settings.provider_timeout)
        except httpx.TimeoutException:
            raise ProviderError(504, f"{self.name} did not reply within {settings.provider_timeout:.0f}s.")
        except httpx.HTTPError as exc:
            raise ProviderError(502, f"Could not reach {self.name}: {type(exc).__name__}.")
        if response.status_code >= 400:
            try:
                detail = response.json()["error"]["message"]
            except Exception:
                detail = "no error message"
            detail = detail.replace(self.key(), "[key]")
            raise ProviderError(429 if response.status_code == 429 else 502, f"{self.name} returned {response.status_code}: {detail[:300]}")
        try:
            return self.parse(response.json())
        except (KeyError, IndexError, TypeError, ValueError):
            raise ProviderError(502, f"{self.name} sent a response in an unexpected format.")


class OpenAIProvider(Provider):
    name, key_env = "openai", "OPENAI_API_KEY"

    def key(self):
        return settings.openai_api_key

    def request(self, model, messages, max_tokens):
        return (f"{settings.openai_base_url}/chat/completions", {"Authorization": f"Bearer {self.key()}"},
                {"model": model, "messages": messages, "max_completion_tokens": max_tokens})

    def parse(self, data):
        usage = data.get("usage") or {}
        return {"content": data["choices"][0]["message"]["content"] or "",
                "input_tokens": usage.get("prompt_tokens"), "output_tokens": usage.get("completion_tokens")}


class AnthropicProvider(Provider):
    name, key_env = "anthropic", "ANTHROPIC_API_KEY"

    def key(self):
        return settings.anthropic_api_key

    def request(self, model, messages, max_tokens):
        system = "\n\n".join(m["content"] for m in messages if m["role"] == "system")
        body = {"model": model, "max_tokens": max_tokens, "messages": [m for m in messages if m["role"] != "system"]}
        if system:
            body["system"] = system
        return (f"{settings.anthropic_base_url}/messages", {"x-api-key": self.key(), "anthropic-version": "2023-06-01"}, body)

    def parse(self, data):
        usage = data.get("usage") or {}
        return {"content": "".join(b.get("text", "") for b in data["content"]),
                "input_tokens": usage.get("input_tokens"), "output_tokens": usage.get("output_tokens")}


PROVIDERS: dict[str, Provider] = {p.name: p for p in (OpenAIProvider(), AnthropicProvider())}
