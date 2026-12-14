import os
import tempfile

os.environ["DATABASE_URL"] = os.environ.get("TEST_DATABASE_URL") or f"sqlite:///{tempfile.mkdtemp()}/test.db"
os.environ["USE_NEURAL"] = "0"
os.environ["APP_API_KEY"] = ""
for name in ("OPENAI_API_KEY", "ANTHROPIC_API_KEY"):
    os.environ[name] = ""

import pytest
from fastapi.testclient import TestClient

from backend.core.config import settings
from backend.database.db import Base, engine
from backend.main import app

settings.openai_api_key = settings.anthropic_api_key = settings.app_api_key = ""


@pytest.fixture()
def client():
    Base.metadata.drop_all(engine)
    with TestClient(app) as c:
        yield c
