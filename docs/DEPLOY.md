# Deployment

## Backend on Render
* Build: `pip install -r backend/requirements.txt`
* Start: `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`
* Environment: `APP_API_KEY` (required for a public URL), `DATABASE_URL` (PostgreSQL, starting `postgresql+psycopg2://`), `REDIS_URL`, `CORS_ORIGINS` (your Vercel URL), provider keys, `PYTHON_VERSION=3.12.8`, `USE_NEURAL=0` on small instances.

## Frontend on Vercel
* Root directory: `frontend`
* Environment: `VITE_API_URL=https://your-backend.onrender.com`

After opening the site, enter the APP_API_KEY value in Settings. Do not put it in a VITE_ variable: those are public.
