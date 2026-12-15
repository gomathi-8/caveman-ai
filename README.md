# Caveman AI
Think less. Optimize more. An LLM prompt and context optimization platform.

**Live demo:** https://caveman-ai.vercel.app

**Demo password:** available on request. Contact me at gomathisasikala89@gmail.com
After opening the site, go to Settings, enter the password under "Backend access key" and click "Use key".

Note: the demo runs on a free server, so the first load can take about a minute.

## Run it on Windows (PowerShell)
Needs Python 3.12 or newer and Node.js 22 or newer.

Terminal 1, backend (from the Caveman_AI folder):

    py -3.12 -m venv .venv
    .\.venv\Scripts\python -m pip install -r backend\requirements.txt
    Copy-Item .env.example .env
    .\.venv\Scripts\python -m uvicorn backend.main:app --reload --port 8000

Terminal 2, frontend:

    cd frontend
    npm install
    npm run dev

Open http://localhost:5173. API docs are at http://localhost:8000/docs.
The first token count downloads the tiktoken data, so be online once.

## Optional
* **LLM replies:** put `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` in `.env`, then restart the backend. Calls are billed by the provider.
* **Neural similarity:** `.\.venv\Scripts\python -m pip install -r backend\requirements-ai.txt`. Without it the app uses TF-IDF, which scores rewording more harshly.
* **PostgreSQL / Redis:** set `DATABASE_URL` and `REDIS_URL` in `.env`. Without them: SQLite and an in-memory cache.

## Tests
    .\.venv\Scripts\python -m pytest backend\tests
    cd frontend; npm test

## How it fits together
See `docs/ARCHITECTURE.md` (design, API, redesigning the UI) and `docs/DEPLOY.md`.
