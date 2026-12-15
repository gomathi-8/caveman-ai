import json
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import pytest

from backend.core.config import settings

TEXT = "Could you please explain recursion? I would like you to use a simple example. Thank you so much!"


def test_health(client):
    assert client.get("/api/health").json()["status"] == "ok"


def test_compress_then_dashboard_uses_real_numbers(client):
    assert client.get("/api/dashboard/metrics").json()["requests"] == 0
    result = client.post("/api/compress", json={"text": TEXT}).json()
    assert result["optimized_tokens"] < result["original_tokens"]
    metrics = client.get("/api/dashboard/metrics").json()
    assert metrics["requests"] == 1 and metrics["tokens_saved"] == result["tokens_saved"]


@pytest.mark.parametrize("payload", [{"text": "   "}, {"text": ""}, {"text": "x", "level": "max"}, {}])
def test_invalid_requests(client, payload):
    assert client.post("/api/compress", json=payload).status_code == 422


def test_analyze_and_cost(client):
    a = client.post("/api/analyze-tokens", json={"text": TEXT, "optimized_text": "Explain recursion."}).json()
    assert a["tokens_saved"] > 0
    body = {"original_tokens": 1_000_000, "optimized_tokens": 500_000, "model": "gpt-4o-mini"}
    assert client.post("/api/estimate-cost", json=body).json()["savings"] == pytest.approx(0.075)
    assert client.post("/api/estimate-cost", json={**body, "model": "nope"}).status_code == 404
    client.put("/api/settings/pricing", json={"pricing": {"nope": {"input": 2, "output": 4}}})
    assert client.post("/api/estimate-cost", json={**body, "model": "nope"}).json()["savings"] == pytest.approx(1.0)


def test_benchmark(client):
    report = client.post("/api/benchmark", json={"text": TEXT, "runs": 2}).json()
    assert [r["level"] for r in report["rows"]] == ["light", "balanced", "aggressive", "caveman"]
    assert client.get("/api/benchmark/history").json()["reports"]


def test_context_memory(client):
    def call(**body):
        return client.post("/api/context/manage", json=body)

    cid = call(action="create", title="Project").json()["id"]
    for text in ("The launch date is 5 May.", "I like Python.", "I like Python.", "The launch date is 9 June."):
        call(action="add", conversation_id=cid, content=text)
    messages = call(action="view", conversation_id=cid).json()["messages"]
    assert messages[0]["outdated_by"] and messages[1]["repeated_by"]
    built = call(action="build", conversation_id=cid, max_tokens=200).json()
    assert built["tokens_used"] <= 200 and "5 May" not in json.dumps(built["context"])
    assert call(action="build", conversation_id=cid, max_tokens=200).json()["cached"]
    assert call(action="view", conversation_id=999).status_code == 404


def test_gateway_without_key_fails_honestly(client):
    r = client.post("/api/gateway/chat", json={"messages": [{"role": "user", "content": TEXT}]})
    assert r.status_code == 503 and "OPENAI_API_KEY" in r.json()["detail"]
    preview = client.post("/api/gateway/chat", json={"preview": True, "messages": [{"role": "user", "content": TEXT}]}).json()
    assert preview["preview"] and not preview["responses"]
    assert client.get("/api/dashboard/metrics").json()["requests"] == 0


def test_only_gateway_and_pricing_need_the_key(client):
    settings.app_api_key = "secret"
    msg = {"messages": [{"role": "user", "content": TEXT}]}
    try:
        assert client.post("/api/compress", json={"text": TEXT}).status_code == 200
        assert client.get("/api/dashboard/metrics").status_code == 200
        assert client.post("/api/gateway/chat", json={**msg, "preview": True}).status_code == 200
        assert client.post("/api/gateway/chat", json=msg).status_code == 401
        assert client.put("/api/settings/pricing", json={"pricing": {"m": {"input": 1, "output": 1}}}).status_code == 401
        h = {"X-API-Key": "secret"}
        assert client.put("/api/settings/pricing", json={"pricing": {"m": {"input": 1, "output": 1}}}, headers=h).status_code == 200
        assert client.post("/api/gateway/chat", json=msg, headers=h).status_code == 503  # key ok, no provider key
    finally:
        settings.app_api_key = ""


class Upstream(BaseHTTPRequestHandler):
    """Local stand-in for a provider, used only to test the adapters."""

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        if body["model"] == "broken":
            status, data = 500, {"error": {"message": "boom"}}
        elif self.path.endswith("/messages"):
            status, data = 200, {"content": [{"type": "text", "text": "hi"}], "usage": {"input_tokens": 3, "output_tokens": 1}}
        else:
            status, data = 200, {"choices": [{"message": {"content": "hi"}}], "usage": {"prompt_tokens": 3, "completion_tokens": 1}}
        raw = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def log_message(self, *args):
        pass


@pytest.fixture()
def upstream(monkeypatch):
    server = ThreadingHTTPServer(("127.0.0.1", 0), Upstream)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/v1"
    for name in ("openai", "anthropic"):
        monkeypatch.setattr(settings, f"{name}_api_key", "test-key")
        monkeypatch.setattr(settings, f"{name}_base_url", url)
    monkeypatch.setenv("NO_PROXY", "127.0.0.1")
    yield
    server.shutdown()


@pytest.mark.parametrize("provider", ["openai", "anthropic"])
def test_gateway_adapters(client, upstream, provider):
    body = {"provider": provider, "mode": "compare", "messages": [{"role": "system", "content": "Be brief."}, {"role": "user", "content": TEXT}]}
    out = client.post("/api/gateway/chat", json=body).json()
    assert out["responses"]["optimized"]["content"] == "hi" and out["responses"]["original"]["input_tokens"] == 3
    assert out["outgoing"][0]["content"] == "Be brief."
    assert client.get("/api/dashboard/metrics").json()["requests"] == 1
    assert client.post("/api/gateway/chat", json={**body, "model": "broken"}).status_code == 502
