# Caveman AI

**Think less. Optimize more.**

Caveman AI is a full-stack platform that shortens LLM prompts and conversation history before they reach the model. It counts tokens, estimates the cost saved, checks that the meaning survived, and can send the shortened request to an LLM provider so you can compare the two answers.

**Live demo:** https://caveman-ai.vercel.app

> The demo runs on free hosting, so the first load can take about a minute while the server wakes up.
> Every page works without a password. Sending a real request on the **LLM gateway** page needs a demo password, which is available on request (see gomathisasikala89@gmail.com).

![Landing page](docs/screenshots/01-landing.jpg)

---

## Contents

1. [Why this project exists](#why-this-project-exists)
2. [Features](#features)
3. [Screenshots](#screenshots)
4. [How the compression works](#how-the-compression-works)
5. [Tech stack](#tech-stack)
6. [Project structure](#project-structure)
7. [Run it on your computer](#run-it-on-your-computer)
8. [Configuration](#configuration)
9. [API reference](#api-reference)
10. [Testing](#testing)
11. [Deployment](#deployment)
12. [Security](#security)
13. [Limitations](#limitations)
14. [Contact](#contact)

---

## Why this project exists

LLM providers charge by the token. Prompts often carry words that add cost but no meaning: greetings, "please", "basically", repeated sentences, and long chat history. Caveman AI removes that waste while protecting the parts that must not change, such as numbers, links, code and "do not" rules.

The name comes from the way a caveman talks: few words, same meaning.

> *"Hello, I hope you are doing well. Could you please give me some water? Thank you so much!"* becomes *"Give water."*

Shorter is not automatically better, so every result is scored for similarity and fact retention and labelled **safe**, **review** or **risky**.

---

## Features

| # | Feature | What it does |
|---|---|---|
| 1 | **Smart context compressor** | Four compression levels, side-by-side original and optimized text, a highlighted view of every removed word, copy and download. |
| 2 | **Token and cost analyzer** | Counts tokens with `tiktoken`, shows tokens saved and percent reduced, and estimates cost before and after from prices you can edit. |
| 3 | **Compression engine** | A hybrid pipeline of protection, duplicate detection, phrase rewriting and sentence ranking, with a quality check on the result. |
| 4 | **LLM proxy gateway** | Optimizes a request, forwards it to OpenAI or Anthropic, and in compare mode shows the original and optimized replies side by side with latency. |
| 5 | **Context memory manager** | Stores conversations, flags repeated and outdated messages, supports pinning, and builds a context that fits a token limit. |
| 6 | **Performance benchmarking** | Runs every level on the same text and compares tokens, speed, similarity and retained facts. Exports a Markdown report. |

Also included:

- A **dashboard** whose numbers come only from real runs stored in the database. Nothing is hard-coded.
- A **preview mode** on the gateway that shows the exact request that would be sent, without calling any provider.
- Responsive pages, keyboard focus styles, and reduced-motion support.

---

## Screenshots

| Compressor | Dashboard |
|---|---|
| ![Compressor](docs/screenshots/02-compressor.jpg) | ![Dashboard](docs/screenshots/09-dashboard.jpg) |

| Benchmarking | Compression engine |
|---|---|
| ![Benchmark](docs/screenshots/07-benchmark.jpg) | ![Engine](docs/screenshots/04-engine.jpg) |

| LLM gateway | Context memory |
|---|---|
| ![Gateway](docs/screenshots/05-gateway.jpg) | ![Memory](docs/screenshots/06-memory.jpg) |

---

## How the compression works

```
Input text
   |
   1. Protect      code, links, emails and quoted text are set aside, untouched
   2. Normalize    clean up spacing and line breaks
   3. Deduplicate  remove exact and near-duplicate sentences
                   (never if a number or a rule such as "must not" differs)
   4. Rewrite      replace wordy phrases ("in order to" -> "to")
   5. Rank         stronger levels drop the least important sentences
   6. Verify       score similarity and fact retention, label the result
   |
Optimized text
```

If the result would not use fewer tokens, the original text is returned unchanged.

### Compression levels

| Level | What it does |
|---|---|
| **Light** | Tidies spacing and removes exact repeats. |
| **Balanced** | Also rewrites wordy phrases, drops polite filler and near-repeats. |
| **Aggressive** | Also drops hedging words and low-value sentences. |
| **Caveman** | Also drops articles ("a", "an", "the"). Strongest, so read the result before using it. |

### Quality check

| Signal | Meaning |
|---|---|
| **Similarity** | How close the optimized text is to the original. Uses `sentence-transformers` (`all-MiniLM-L6-v2`) when installed, otherwise TF-IDF cosine similarity. |
| **Fact retention** | Whether numbers, dates, links, emails, code, quotes, names and rules such as "not" or "must" are still present. |
| **Verdict** | **Safe**, **review** or **risky**, based on both signals. |

### Example

Sample prompt on the Context compressor page, with the Balanced level and model `gpt-4o-mini`:

| | Tokens |
|---|---|
| Original | 132 |
| Optimized | 80 |
| Saved | 52 (39.4%) |

The numbers, dates and the "must not include customer names" rule were all kept. Results vary with your text.

---

## Tech stack

**Frontend:** React, Vite, Tailwind CSS, Framer Motion, Lucide icons, Recharts, React Router, Axios

**Backend:** Python 3.12, FastAPI, Pydantic, SQLAlchemy, Uvicorn

**NLP and tokenization:** `tiktoken`, optional `sentence-transformers`, custom rule-based and statistical algorithms

**Data:** SQLite by default, PostgreSQL supported. In-memory cache by default, Redis supported.

**LLM providers:** OpenAI and Anthropic through separate adapters. Any service that uses the OpenAI request format also works by changing `OPENAI_BASE_URL` (for example Groq).

**Testing:** Pytest, Vitest, React Testing Library

**Hosting:** Vercel (frontend), Render (backend)

---

## Project structure

```
Caveman_AI/
├── backend/
│   ├── api/                  # REST routes
│   ├── core/                 # config, cache, security
│   ├── engines/
│   │   ├── compression/      # rules and the compression pipeline
│   │   ├── tokenization/     # token counting
│   │   ├── semantic/         # similarity and fact retention
│   │   └── benchmarking/     # benchmark runner
│   ├── services/             # optimizer, providers, memory, pricing
│   ├── database/             # database connection
│   ├── models/               # table definitions
│   ├── schemas/              # request validation
│   ├── tests/
│   └── main.py
├── frontend/
│   └── src/
│       ├── components/       # shared UI, background, charts, diff view
│       ├── pages/            # one file per page
│       ├── layouts/
│       ├── services/api.js   # every backend call lives here
│       ├── hooks/
│       └── styles/index.css  # colors, fonts and button styles
├── docs/                     # architecture, deployment, screenshots
├── .env.example
└── README.md
```

The frontend and backend are fully separate. The interface can be redesigned without changing the backend, because pages talk to it only through `frontend/src/services/api.js`.

---

## Run it on your computer

**You need:** Python 3.12 or newer, and Node.js 22 or newer.

### 1. Start the backend (Windows PowerShell, from the project folder)

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python -m pip install -r backend\requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\python -m uvicorn backend.main:app --reload --port 8000
```

It is ready when you see `Application startup complete`. Check it at http://localhost:8000/api/health. Interactive API docs are at http://localhost:8000/docs.

The first token count downloads the `tiktoken` data, so be online the first time.

### 2. Start the frontend (a second terminal)

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

### macOS and Linux

```bash
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt
cp .env.example .env
.venv/bin/python -m uvicorn backend.main:app --reload --port 8000
```

### Optional upgrades

| Upgrade | How |
|---|---|
| **Real LLM replies** | Add `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` to `.env`, then restart the backend. The provider bills you for these calls. |
| **A free provider such as Groq** | Set `OPENAI_API_KEY` to your Groq key and `OPENAI_BASE_URL=https://api.groq.com/openai/v1`. Then add a Groq model name, for example `openai/gpt-oss-20b`, in Settings with prices of `0`. |
| **Better meaning check** | `.\.venv\Scripts\python -m pip install -r backend\requirements-ai.txt`, then restart. Downloads a language model on first use. |
| **PostgreSQL and Redis** | Set `DATABASE_URL` and `REDIS_URL` in `.env`. |

---

## Configuration

Copy `.env.example` to `.env`. Never commit `.env`.

| Variable | Purpose | Default |
|---|---|---|
| `OPENAI_API_KEY` | Key for OpenAI, or for any OpenAI-compatible service | empty |
| `OPENAI_BASE_URL` | Address of the OpenAI-style service | `https://api.openai.com/v1` |
| `ANTHROPIC_API_KEY` | Key for Anthropic | empty |
| `ANTHROPIC_BASE_URL` | Address of the Anthropic service | `https://api.anthropic.com/v1` |
| `DATABASE_URL` | SQLAlchemy database address | local SQLite file |
| `REDIS_URL` | Redis address. Without it, an in-memory cache is used | empty |
| `APP_API_KEY` | Access password for the gateway and price editing. Empty means no lock | empty |
| `CORS_ORIGINS` | Website addresses allowed to call the backend | `http://localhost:5173` |
| `USE_NEURAL` | `1` uses `sentence-transformers` if installed, `0` forces TF-IDF | `1` |
| `PROVIDER_TIMEOUT` | Seconds to wait for an LLM provider | `60` |

On the frontend, `VITE_API_URL` is the public address of the backend. It is only needed in production, and it is public, so never put a secret in it.

---

## API reference

| Method | Path | Purpose | Password |
|---|---|---|---|
| GET | `/api/health` | Server status | no |
| POST | `/api/compress` | Compress text at a chosen level | no |
| POST | `/api/analyze-tokens` | Count tokens, optionally compare two texts | no |
| POST | `/api/estimate-cost` | Estimate cost before and after | no |
| POST | `/api/gateway/chat` | Optimize and forward a request | **yes**, except `preview: true` |
| POST | `/api/context/manage` | Conversations: `list`, `create`, `add`, `view`, `pin`, `build`, `delete` | no |
| POST | `/api/benchmark` | Compare compression levels | no |
| GET | `/api/benchmark/history` | Last 10 reports | no |
| GET | `/api/dashboard/metrics` | Totals from logged runs | no |
| GET | `/api/settings/pricing` | Read model prices | no |
| PUT | `/api/settings/pricing` | Save model prices | **yes** |

When a password is required, send it in the `X-API-Key` header. The website does this for you once you enter it under **Settings, Backend access key**.

Example:

```bash
curl -X POST http://localhost:8000/api/compress \
  -H "Content-Type: application/json" \
  -d '{"text": "Could you please explain recursion? Thank you so much!", "level": "balanced", "model": "gpt-4o-mini"}'
```

---

## Testing

```powershell
# Backend (22 tests)
.\.venv\Scripts\python -m pytest backend\tests

# Frontend
cd frontend
npm test
```

The backend tests cover compression behaviour (details such as numbers, links and code survive at every level), input validation, the dashboard using real logged numbers, context memory, benchmarking, the access password, and both provider adapters. The provider adapters are tested against a small local stand-in server, so no paid key is needed to run the tests.

The backend tests also pass against real PostgreSQL and Redis when `TEST_DATABASE_URL` and `REDIS_URL` are set.

---

## Deployment

The live demo uses **Vercel** for the frontend and **Render** for the backend. Full steps are in [`docs/DEPLOY.md`](docs/DEPLOY.md).

**Backend on Render**

- Build command: `pip install -r backend/requirements.txt`
- Start command: `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`
- Environment: `APP_API_KEY`, `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `CORS_ORIGINS` (your Vercel address), `USE_NEURAL=0`, `PYTHON_VERSION=3.12.8`

**Frontend on Vercel**

- Root directory: `frontend`
- Environment: `VITE_API_URL` set to your Render address, with no trailing `/`

---

## Security

- Provider keys live only in the backend environment. They are never sent to the browser.
- The gateway and price editing are protected by an access password, compared in constant time.
- Provider error messages have the key removed before they are shown.
- All inputs are validated, with length limits, and empty text is rejected.
- Token counts and costs are labelled as **estimates**. Your provider's bill is the real figure.

---

## Limitations

- The rewrite rules are written for **English**.
- Outdated-fact detection compares numbers in similar messages. It will miss a change that is only stated in words.
- Conversation summaries are **extractive**: they pick existing sentences and do not write new ones.
- A similarity score is a signal, not proof that the meaning is unchanged. Read the output before using it for something important.
- On the free demo host, saved history and added models can reset when the server restarts, and all visitors share one database.
- There are no user accounts. One shared password protects the gateway.

---

## Contact

Built by **Gomathi**, B.Tech Artificial Intelligence and Data Science.

- Email: gomathisasikala89@gmail.com
- LinkedIn: https://www.linkedin.com/in/gomathi-s-a90993385?utm_source=share_via&utm_content=profile&utm_medium=member_android

To try the gateway on the live demo, email me for the demo password.
