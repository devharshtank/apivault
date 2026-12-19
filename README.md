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

Requires Python 3.15 or newer, [uv](https://docs.astral.sh/uv/) and Node.js.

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

## Configuration

Backend environment variables (`backend/.env`):

| Variable | Required | Purpose |
| --- | --- | --- |
| `SECRET_KEY` | yes | Signs auth tokens. Use a long random value. |
| `DATABASE_URL` | no | Defaults to `sqlite:///./apivault.db`. |
| `CORS_ORIGINS` | no | Comma-separated browser origins allowed to call the API. Defaults to the local dev server. |

Frontend: see `frontend/.env.example`.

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
