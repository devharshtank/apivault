# PUSHAN

> Navigate every API.

PUSHAN is a developer-friendly API testing and documentation platform that helps developers build, test, organize, and understand APIs. It is a small web-based API client: build an HTTP request, send it, inspect the response, save it to a collection and reuse it with environment variables.

- **Backend:** Python, FastAPI, HTTPX, SQLAlchemy (SQLite by default), JWT auth
- **Frontend:** Next.js, Tailwind CSS

## Features

- Methods GET, POST, PUT, PATCH, DELETE with query parameters, headers and JSON, text or form bodies
- Response viewer with status, duration, size, headers and formatted JSON
- Collections and saved requests
- Request history
- Environments with `{{variable}}` substitution in the URL, headers, parameters and body
- User accounts. Each user only sees their own data.

## Run locally

Requires Python 3.13 or newer, [uv](https://docs.astral.sh/uv/) and Node.js.

```bash
# Backend (http://localhost:8000)
cd backend
cp .env.example .env        # then set SECRET_KEY
uv run fastapi dev app/main.py

# Fronten# Fronten# Fronten# Fronten# Fronten# Fronten# Fronten# Fronten#
npm install
npm run dev
```

Interactive API docs are at http://localhost:8000/docs.

## Deploy for free

The frontend runs on Vercel, the API on Render, and the data in Neon Postgres. All three have free plans.

1. **Database (Neon).** Create a project at [neon.tech](https://neon.tech) and copy the connection string. Render's own free Postgres expires after 30 days, and Render's free web services lose local files on every restart, so SQLite cannot be used there.
2. **API (Render).** In Render choose *New > Blueprint* and select this repository and branch. It reads `render.yaml`. When asked, set `DATABASE_URL` to the Neon string. Leave `CORS_ORIGINS` empty for now. `SECRET_KEY` is generated for you.
3. **Frontend (Vercel).** Import the repository and set the *Root Directory* to `frontend`. Add `NEXT_PUBLIC_API_URL` with the Render URL (for example `https://pushan-api.onrender.com`) and deploy. The value is read at build time, so changing it later needs a redeploy.
4. **Connect them.** Back in Render, set `CORS_ORIGINS` to the Vercel URL with no trailing slash, then let the API redeploy.

Free limits: the API sleeps after 15 minutes without traffic and takes about a minute to wake up.

## Configuration

Backend environment variables (`backend/.env`):

| Variable | Required | Purpose |
| --- | --- | --- |
| `SECRET_KEY` | yes | Signs auth tokens. Use a long random value. |
| `DATABASE_URL` | no | Defaults to `sqlite:///./apivault.db`. |
| `CORS_ORIGINS` | no | Comma-separated browser origins allowed to call the API. Defaults to the local dev server. |

Frontend environment variables (`frontend/.env.local`, or the Vercel project settings). All are read at build time, so changing one needs a redeploy.

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | yes | Base URL of the API. |
| `NEXT_PUBLIC_SITE_URL` | no | Public site URL for canonical links, the sitemap and share images. Defaults to the Vercel production domain. |
| `NEXT_PUBLIC_GA_ID` | no | Google Analytics 4 measurement ID (`G-...`). Analytics is off when unset. On Vercel, set it for Production only. |
| `GOOGLE_SITE_VERIFICATION` | no | Google Search Console token, from its "HTML tag" method. |

Analytics loads only after a visitor accepts it in the cookie banner, and they can change that under "Cookie settings" in the landing page footer or the account menu. It records page views and the `sign_up` and `login` events. The app never sends it emails, request URLs, headers or bodies.

## Tests

```bash
cd backend
uv run pytest
```

## Outgoing request safety

PUSHAN sends requests to URLs that users provide, so the request runner protects the server:

- Only `http` and `https` URLs are allowed. Credentials inside the URL are rejected.
- The hostname is resolved when the connection opens. The request is refused unless every resolved address is public, and the connection goes to the address that was checked. This blocks loopback, private, link-local (including cloud metadata at `169.254.169.254`) and other reserved ranges, and stops DNS rebinding.
- Redirects are followed by hand, up to 5, and each target is checked again. `Authorization` and `Cookie` headers are dropped when a redirect leaves the original host.
- Proxy environment variables are ignored.
- Timeouts: 5 s to connect, 15 s per read, 30 s in total.
- Limits: 1 MB request body and 5 MB response.
- Query values that look like secrets (`token`, `api_key`, `password` and similar) are redacted before a URL is stored in history. Variable placeholders are stored instead of their values. Headers and bodies are never stored in history.

Not implemented yet: rate limits per user.
