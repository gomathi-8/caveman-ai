import os
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / ".env")


def env(name: str, default: str = "") -> str:
    return os.getenv(name, "").strip() or default


class Settings:
    database_url = env("DATABASE_URL", f"sqlite:///{ROOT / 'caveman.db'}")
    redis_url = env("REDIS_URL")
    app_api_key = env("APP_API_KEY")
    cors_origins = [o.strip() for o in env("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")]
    openai_api_key = env("OPENAI_API_KEY")
    openai_base_url = env("OPENAI_BASE_URL", "https://api.openai.com/v1")
    anthropic_api_key = env("ANTHROPIC_API_KEY")
    anthropic_base_url = env("ANTHROPIC_BASE_URL", "https://api.anthropic.com/v1")
    use_neural = env("USE_NEURAL", "1") == "1"
    provider_timeout = float(env("PROVIDER_TIMEOUT", "60"))


settings = Settings()
