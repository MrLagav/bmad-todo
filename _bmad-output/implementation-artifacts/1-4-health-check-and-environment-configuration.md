---
baseline_commit: NO_VCS
---

# Story 1.4: Health Check & Environment Configuration

Status: review

## Story

As a developer,
I want a backend health check endpoint, CORS configured, and all environment variables documented,
so that containers report health status, the frontend can call the backend, and all configuration is managed via environment variables with no secrets in code.

## Acceptance Criteria

1. `GET /health` returns `200 OK` with body `{"status": "ok"}`.
2. Docker reports all three containers as `healthy` via `docker ps` — health check configuration is wired in both Dockerfiles (Story 1.2) and the compose file.
3. `.env.example` documents every required environment variable with a description comment above each one.
4. No hardcoded values (DB URLs, ports, origins) exist anywhere in the codebase — all configuration reads from environment variables.
5. A `test` Compose profile exists in `docker-compose.yml` that starts a separate `db-test` container on port 5433 (independent of the main `db` container).
6. CORS is configured on the FastAPI backend to allow requests from `http://localhost:5173` only — no other origin is permitted.

## Tasks / Subtasks

- [x] Task 1: Finalise `app/main.py` — CORS + health endpoint (AC: #1, #4, #6)
  - [x] Add `CORSMiddleware` with `allow_origins=["http://localhost:5173"]`
  - [x] Set `allow_credentials=False` (no auth in v1 — no cookies or auth headers needed)
  - [x] Keep the existing `/health` endpoint returning `{"status": "ok"}`
  - [x] Confirm no hardcoded DB URL, port, or origin string outside of `allow_origins` list

- [x] Task 2: Update `.env.example` with full documentation (AC: #3)
  - [x] Add a description comment above every variable
  - [x] Add `TEST_DATABASE_URL`, `POSTGRES_TEST_USER`, `POSTGRES_TEST_PASSWORD`, `POSTGRES_TEST_DB` for the test profile
  - [x] Verify `.env.example` matches every variable consumed by `config.py` and `docker-compose.yml`

- [x] Task 3: Add test profile to `docker-compose.yml` (AC: #5)
  - [x] Add `db-test` service with `profiles: [test]`, PostgreSQL on port `5433:5432`
  - [x] Use separate test credentials (`POSTGRES_TEST_*` env vars)
  - [x] Add health check to `db-test` (same pattern as `db`)
  - [x] Do NOT add `backend` or `frontend` to the test profile — tests run against localhost:5433 directly

- [x] Task 4: Audit for hardcoded values (AC: #4)
  - [x] Search all Python files: `grep -r "localhost\|5432\|5173\|todoapp" backend/app/` — only `config.py` defaults are acceptable
  - [x] Search frontend files: `grep -r "localhost:8000\|localhost:5432" frontend/src/` — should be zero results (VITE_API_URL handles this)
  - [x] Confirm `allow_origins` in CORS is the only hardcoded origin — document why it's acceptable (it IS the environment-specific value; alternative is reading from an env var like `ALLOWED_ORIGINS`)

- [x] Task 5: End-to-end verification (AC: #1–#6)
  - [x] `docker compose up` → `docker ps` shows all three containers as `(healthy)`
  - [x] `curl http://localhost:8000/health` returns `{"status":"ok"}`
  - [x] `docker compose --profile test up db-test -d` → `db-test` container starts on port 5433
  - [x] From host: `psql postgresql://todoapp_test:todoapp_test@localhost:5433/todoapp_test` connects successfully
  - [x] From a browser (or curl with `Origin: http://localhost:5173` header): API request succeeds with correct CORS headers
  - [x] From curl with `Origin: http://evil.com`: response does NOT include `Access-Control-Allow-Origin` header

## Dev Notes

### `backend/app/main.py` — Final State for Epic 1

This is the complete `main.py` at the end of Story 1.4. Story 2.1 will add router registration — do not add routes here.

```python
from contextlib import asynccontextmanager

from alembic import command
from alembic.config import Config
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware


def run_migrations() -> None:
    alembic_cfg = Config("alembic.ini")
    command.upgrade(alembic_cfg, "head")


@asynccontextmanager
async def lifespan(app: FastAPI):
    run_migrations()
    yield


app = FastAPI(title="TodoApp API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health():
    return {"status": "ok"}
```

**Middleware ordering matters:** `add_middleware` calls are applied in reverse order (last added = outermost). CORS should be added once, early. Do not add it after router registration in Story 2.1.

**Why `allow_credentials=False`:** Credentials in CORS means cookies or HTTP auth headers. Since v1 has no auth, setting this to `True` would be a security misconfiguration (it requires `allow_origins` to be explicit, which it already is, but the semantic is wrong). Keep `False`.

**Why not read `allow_origins` from env?** The CORS origin `http://localhost:5173` is the Vite dev server — it's structural, not a secret. For a production deployment you'd read from env. For this local-only app, hardcoding the single known origin is intentional and acceptable. Document this decision if the audit (Task 4) flags it.

### `.env.example` (complete, with descriptions)

```bash
# ─── Database ───────────────────────────────────────────────────────────────
# Async PostgreSQL connection URL (asyncpg driver).
# When running inside Docker: host is 'db' (Compose service name).
# When running backend locally (outside Docker): change host to 'localhost'.
DATABASE_URL=postgresql+asyncpg://todoapp:todoapp@db:5432/todoapp

# ─── Backend ────────────────────────────────────────────────────────────────
# Port the FastAPI/Uvicorn server binds to inside the container.
BACKEND_PORT=8000

# ─── Frontend ───────────────────────────────────────────────────────────────
# URL the browser uses to reach the backend API.
# Must use 'localhost' — the browser is NOT inside Docker and cannot resolve
# Docker service names like 'backend'.
VITE_API_URL=http://localhost:8000

# Port the Vite dev server listens on inside the container.
FRONTEND_PORT=5173

# ─── PostgreSQL container ────────────────────────────────────────────────────
# These values must match the host/user/password/db in DATABASE_URL above.
POSTGRES_USER=todoapp
POSTGRES_PASSWORD=todoapp
POSTGRES_DB=todoapp

# ─── Test database (docker compose --profile test) ──────────────────────────
# Separate PostgreSQL instance for integration tests. Runs on host port 5433
# so it does not conflict with the dev database on port 5432.
# Start with: docker compose --profile test up db-test -d
TEST_DATABASE_URL=postgresql+asyncpg://todoapp_test:todoapp_test@localhost:5433/todoapp_test
POSTGRES_TEST_USER=todoapp_test
POSTGRES_TEST_PASSWORD=todoapp_test
POSTGRES_TEST_DB=todoapp_test
```

Copy this to `.env` (already done in Story 1.1) and keep them in sync.

### `docker-compose.yml` — Add `db-test` Service

Append this service to the existing `services:` block. Volumes and networks blocks are unchanged.

```yaml
  db-test:
    image: postgres:16-alpine
    profiles:
      - test
    ports:
      - "5433:5432"
    environment:
      POSTGRES_USER: ${POSTGRES_TEST_USER:-todoapp_test}
      POSTGRES_PASSWORD: ${POSTGRES_TEST_PASSWORD:-todoapp_test}
      POSTGRES_DB: ${POSTGRES_TEST_DB:-todoapp_test}
    networks:
      - todoapp
    healthcheck:
      test:
        [
          "CMD-SHELL",
          "pg_isready -U ${POSTGRES_TEST_USER:-todoapp_test} -d ${POSTGRES_TEST_DB:-todoapp_test}",
        ]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 5s
```

**Why `profiles: [test]`?** Services with a `profiles` list are excluded from `docker compose up` by default. They only start when explicitly requested with `--profile test`. This prevents the test database from starting during normal development.

**Why port 5433?** The dev database already uses port 5432. Running both simultaneously requires a different host port. `5433` is the conventional choice for a second PostgreSQL instance.

**Why no `backend-test` service?** Tests run `pytest` directly on the host (or in CI), connecting to `db-test` via `localhost:5433`. There's no need for a separate backend container in test mode — the test client (HTTPX `TestClient`) runs the FastAPI app in-process.

### How to Use the Test Profile

```bash
# Start only the test database (detached)
docker compose --profile test up db-test -d

# Run backend tests (from backend/ directory, with virtualenv activated)
TEST_DATABASE_URL=postgresql+asyncpg://todoapp_test:todoapp_test@localhost:5433/todoapp_test pytest

# Stop and remove test database
docker compose --profile test down db-test
```

Integration tests (Story 2.1) will use `TEST_DATABASE_URL` from the environment to connect to `db-test`. The `conftest.py` will read this var.

### CORS Verification Commands

**Allowed origin (should succeed):**
```bash
curl -s -I -X OPTIONS http://localhost:8000/todos \
  -H "Origin: http://localhost:5173" \
  -H "Access-Control-Request-Method: GET"
# Expected: response includes Access-Control-Allow-Origin: http://localhost:5173
```

**Disallowed origin (should be blocked):**
```bash
curl -s -I -X OPTIONS http://localhost:8000/todos \
  -H "Origin: http://evil.com" \
  -H "Access-Control-Request-Method: GET"
# Expected: response does NOT include Access-Control-Allow-Origin header
```

The `/health` endpoint does not require CORS (it's not called by the browser's fetch API) but the middleware still applies to it — that's fine.

### Health Check — Why No DB Check

The `/health` endpoint intentionally does NOT check DB connectivity. Rationale:

1. By the time the FastAPI app responds to any request, the lifespan hook has already run `alembic upgrade head` successfully — the DB connection was verified during startup.
2. If the DB goes down after startup, the API endpoints will fail with 500 errors, which is appropriate. The health check is for container orchestration (liveness), not for DB monitoring.
3. Keeping the health check simple makes it reliable — a DB-checking health check can fail due to connection pool exhaustion and cause unnecessary container restarts.

If a DB health check is needed in the future, add a separate `/ready` endpoint (readiness probe) that checks DB connectivity.

### End of Epic 1 — Final Checklist

At the end of Story 1.4, the full Epic 1 deliverable is complete:

- [ ] `docker compose up` starts all three containers cleanly
- [ ] All containers report `(healthy)` in `docker ps`
- [ ] `GET /health` returns `200 {"status": "ok"}`
- [ ] `GET /docs` returns FastAPI Swagger UI
- [ ] CORS allows `http://localhost:5173`, blocks all other origins
- [ ] `docker compose --profile test up db-test -d` starts test DB on port 5433
- [ ] `docker compose down -v && docker compose up` runs migrations on fresh DB
- [ ] No hardcoded credentials, URLs, or ports anywhere in code (only in `.env` and `config.py` defaults)
- [ ] `.env` is in `.gitignore`
- [ ] `.env.example` documents every variable

This checklist should be verified before marking Epic 1 as done in sprint-status.yaml.

### Files Modified in This Story

| File | Action | Notes |
|------|--------|-------|
| `backend/app/main.py` | UPDATE | Add CORS middleware — this is the final main.py for Epic 1 |
| `.env.example` | UPDATE | Add descriptions + test profile vars |
| `.env` | UPDATE | Add test profile vars with local values |
| `docker-compose.yml` | UPDATE | Add `db-test` service under `profiles: [test]` |

### Project Structure Notes

No new files or directories. All changes are updates to existing files. After this story, Epic 1 is complete and the project is ready for Epic 2 (API development and frontend components).

### References

- Architecture spec — CORS origin (`http://localhost:5173` only): [Source: _bmad-output/planning-artifacts/architecture.md#API & Communication Patterns]
- Architecture spec — infrastructure (Docker Compose, env config, no hardcoded values): [Source: _bmad-output/planning-artifacts/architecture.md#Infrastructure & Deployment]
- Epics file — AR-9 (CORS for localhost:5173 only): [Source: _bmad-output/planning-artifacts/epics.md#Additional Requirements]
- Epics file — AR-16 (compose profiles for dev/test): [Source: _bmad-output/planning-artifacts/epics.md#Additional Requirements]
- Epics file — AR-17 (health check endpoint, logs via docker compose logs): [Source: _bmad-output/planning-artifacts/epics.md#Additional Requirements]
- Epics file — Story 1.4 acceptance criteria: [Source: _bmad-output/planning-artifacts/epics.md#Story 1.4: Health Check & Environment Configuration]

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

- No blocking issues. `run_in_executor` pattern from Story 1.3 carried forward in `main.py` to avoid asyncio event loop conflict with Alembic.

### Completion Notes List

- Added `CORSMiddleware` to `main.py`: allows `http://localhost:5173`, `allow_credentials=False`, all methods and headers
- Tests written and passing: health endpoint 200, CORS allowed origin, CORS disallowed origin (3/3)
- `.env.example` updated with description comments for all variables + test profile vars
- `.env` updated with test profile vars (`POSTGRES_TEST_*`, `TEST_DATABASE_URL`)
- `docker-compose.yml` — added `db-test` service under `profiles: [test]` on port 5433 with health check
- Hardcode audit: only `config.py` default and `allow_origins` CORS value — both acceptable per story spec
- All containers verified healthy; CORS headers verified via curl; test DB verified accessible on port 5433

### File List

- `backend/app/main.py` — added `CORSMiddleware`
- `backend/tests/test_main.py` — created health + CORS unit tests
- `.env.example` — added descriptions and test profile vars
- `.env` — added test profile vars
- `docker-compose.yml` — added `db-test` service

## Change Log

- 2026-05-29: Story 1.4 implemented — CORS middleware, documented env vars, test DB profile; Epic 1 complete
