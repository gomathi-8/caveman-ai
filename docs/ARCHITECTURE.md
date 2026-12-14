# Architecture

    React UI  ->  services/api.js  ->  FastAPI (api/routes.py)
                                          |- services/optimizer.py -> engines/compression, tokenization, semantic
                                          |- services/providers.py -> OpenAI or Anthropic
                                          |- services/memory.py
                                          |- engines/benchmarking
                                          '- database (SQLite/PostgreSQL), core/cache (memory/Redis)

## Compression pipeline
1. Protect code, links, emails and quoted text.
2. Normalize spacing.
3. Remove exact and near-duplicate sentences (never when a number or constraint differs).
4. Rewrite wordy phrases (rules.py).
5. aggressive / caveman: drop the lowest-ranked sentences. Sentences with numbers, questions or constraints are kept.
6. Score similarity and fact retention, then label safe / review / risky.
If the result does not use fewer tokens, the original is returned.

## API
| Method | Path | Purpose |
|---|---|---|
| GET | /api/health | status |
| POST | /api/compress | `{text, level, model}` |
| POST | /api/analyze-tokens | `{text, optimized_text?, model}` |
| POST | /api/estimate-cost | `{original_tokens, optimized_tokens, output_tokens, requests, model}` |
| POST | /api/gateway/chat | `{provider, model, messages, level, mode, preview}` |
| POST | /api/context/manage | `{action: list, create, add, view, pin, build, delete}` |
| POST | /api/benchmark | `{text, levels, model, runs}` |
| GET | /api/benchmark/history | last 10 reports |
| GET | /api/dashboard/metrics | totals from logged runs |
| GET, PUT | /api/settings/pricing | model prices |

## Redesigning the frontend
* Colors, fonts, buttons, panels: `src/styles/index.css`.
* Shared components: `src/components/ui.jsx`; background: `Background.jsx`; charts: `Charts.jsx` (Recharts); diff: `Diff.jsx`.
* Each page in `src/pages` is independent and talks to the backend only through `src/services/api.js`.
* The backend never needs to change for a redesign.

## Known limits
* Rules are written for English.
* Outdated-fact detection compares numbers between similar messages; it will miss changes stated only in words.
* Conversation summaries are extractive (selected sentences), not written by a model.
* A similarity score is a signal, not proof that meaning is unchanged.
* One shared access key; there are no user accounts.
* spaCy, NLTK and Hugging Face tokenizers from the original plan are not used.
