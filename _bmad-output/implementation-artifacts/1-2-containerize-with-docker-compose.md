---
baseline_commit: NO_VCS
---

# Story 1.2: Containerize with Docker Compose

Status: review

## Story

As a developer,
I want all services containerized and orchestrated with Docker Compose,
so that I can run the entire stack with a single `docker compose up` command.

## Acceptance Criteria

1. Running `docker compose up` from the project root starts all three containers — frontend (port 5173), backend (port 8000), and db (port 5432) — without errors.
2. Accessing `http://localhost:5173` in a browser loads the React app served from the frontend container.
3. Accessing `http://localhost:8000/docs` in a browser loads the FastAPI OpenAPI Swagger UI served from the backend container.
4. Both frontend and backend Dockerfiles use multi-stage builds and run as non-root users.
5. `docker compose down && docker compose up` restarts all services cleanly with no errors.
6. `docker compose logs backend` outputs readable Uvicorn startup and request logs to stdout.
7. The frontend container communicates to the backend via Docker's internal network — no hardcoded `localhost` references in container-to-container config. (Note: browser → backend calls use `http://localhost:8000` because the browser is outside Docker — this is correct and expected.)
8. Docker reports all containers as healthy (visible via `docker ps`).

## Tasks / Subtasks

- [x] Task 1: Write backend Dockerfile (multi-stage, non-root) (AC: #4, #6, #8)
  - [x] Stage 1 (`builder`): install dependencies from `requirements.txt`
  - [x] Stage 2 (`runtime`): copy installed packages, add non-root `appuser`, set `USER appuser`
  - [x] Add `HEALTHCHECK` instruction using `python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/health')"` (no curl dependency)
  - [x] CMD: `uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload`

- [x] Task 2: Write frontend Dockerfile (multi-stage, non-root) (AC: #4, #8)
  - [x] Stage 1 (`deps`): `npm ci` to install packages
  - [x] Stage 2 (`runtime`): copy `node_modules` from deps stage, use built-in `node` user (`USER node`)
  - [x] Add `HEALTHCHECK` using `wget -qO- http://localhost:5173 > /dev/null 2>&1 || exit 1` (wget available in alpine)
  - [x] CMD: `npm run dev -- --host` (exposes Vite dev server on `0.0.0.0` for container port binding)

- [x] Task 3: Write `docker-compose.yml` (AC: #1, #5, #7)
  - [x] Define `frontend` service: build `./frontend`, port `5173:5173`, volume mount `./frontend/src`, env `VITE_API_URL`
  - [x] Define `backend` service: build `./backend`, port `8000:8000`, volume mount `./backend/app`, env `DATABASE_URL`, healthcheck
  - [x] Define `db` service: `postgres:16-alpine`, port `5432:5432`, env vars, healthcheck, named volume
  - [x] Add `depends_on` with `condition: service_healthy` — frontend waits on backend, backend waits on db
  - [x] Define named volume `postgres_data`
  - [x] Define `todoapp` bridge network for inter-service communication
  - [x] All values read from environment variables (`.env` file) — no hardcoded credentials

- [x] Task 4: Verify end-to-end (AC: #1–#8)
  - [x] Run `docker compose build` — both images build without errors
  - [x] Run `docker compose up` — all three services start, logs show no errors
  - [x] Run `docker ps` — all containers show `(healthy)` status
  - [x] Open `http://localhost:5173` — React app renders (default Vite + React placeholder is fine at this stage)
  - [x] Open `http://localhost:8000/docs` — FastAPI Swagger UI loads and shows `/health` endpoint
  - [x] Run `docker compose logs backend` — Uvicorn logs are readable
  - [x] Run `docker compose down && docker compose up` — clean restart, no orphan errors
  - [x] Confirm `.env` is not committed (it's in `.gitignore` from Story 1.1)

## Dev Notes

### Critical Networking Subtlety — Read This First

This is the most common mistake when Dockerizing a Vite + FastAPI stack:

**Container-to-container:** Backend hostname inside Docker is `backend` (the service name). The DB hostname is `db`. These are Docker internal DNS names.

**Browser-to-backend:** The user's browser is NOT inside Docker. When the browser fetches `VITE_API_URL`, it uses the host machine's network. So `VITE_API_URL` must be `http://localhost:8000` — NOT `http://backend:8000`.

The frontend container itself does NOT make API calls — only the JavaScript running in the browser does. So `VITE_API_URL=http://localhost:8000` is correct and intentional.

**Summary:**
- `DATABASE_URL` in backend: uses `db` as host → `postgresql+asyncpg://todoapp:todoapp@db:5432/todoapp` ✅
- `VITE_API_URL` in frontend: uses `localhost` as host → `http://localhost:8000` ✅ (browser sees the exposed port)

### `backend/Dockerfile` (complete)

```dockerfile
# Stage 1: install dependencies
FROM python:3.11-slim AS builder
WORKDIR /app
RUN pip install --upgrade pip --no-cache-dir
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Stage 2: runtime
FROM python:3.11-slim AS runtime
WORKDIR /app

# Non-root user
RUN useradd --create-home --shell /bin/bash appuser

# Copy installed packages from builder stage
COPY --from=builder /usr/local/lib/python3.11/site-packages /usr/local/lib/python3.11/site-packages
COPY --from=builder /usr/local/bin /usr/local/bin

# Copy application source
COPY --chown=appuser:appuser . .

USER appuser

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=10s --retries=3 --start-period=10s \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/health')" || exit 1

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]
```

**Note:** `--reload` is intentional for local dev — enables hot reload when `./backend/app` is volume-mounted. Remove it if building a production image later.

### `frontend/Dockerfile` (complete)

```dockerfile
# Stage 1: install dependencies
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json .
RUN npm ci

# Stage 2: dev server
FROM node:20-alpine AS runtime
WORKDIR /app

# node:alpine ships with a built-in 'node' user (uid=1000) — use it
COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node . .

USER node

EXPOSE 5173

HEALTHCHECK --interval=30s --timeout=10s --retries=3 --start-period=15s \
  CMD wget -qO- http://localhost:5173 > /dev/null 2>&1 || exit 1

CMD ["npm", "run", "dev", "--", "--host"]
```

**Note:** `--host` (without a value) tells Vite to bind to `0.0.0.0`, making the dev server reachable via the container's exposed port.

### `docker-compose.yml` (complete)

```yaml
services:
  frontend:
    build:
      context: ./frontend
      target: runtime
    ports:
      - "${FRONTEND_PORT:-5173}:5173"
    volumes:
      - ./frontend/src:/app/src
      - ./frontend/public:/app/public
    environment:
      VITE_API_URL: ${VITE_API_URL:-http://localhost:8000}
    depends_on:
      backend:
        condition: service_healthy
    networks:
      - todoapp

  backend:
    build:
      context: ./backend
      target: runtime
    ports:
      - "${BACKEND_PORT:-8000}:8000"
    volumes:
      - ./backend/app:/app/app
    environment:
      DATABASE_URL: ${DATABASE_URL:-postgresql+asyncpg://todoapp:todoapp@db:5432/todoapp}
    depends_on:
      db:
        condition: service_healthy
    networks:
      - todoapp
    healthcheck:
      test:
        [
          "CMD",
          "python",
          "-c",
          "import urllib.request; urllib.request.urlopen('http://localhost:8000/health')",
        ]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 10s

  db:
    image: postgres:16-alpine
    ports:
      - "5432:5432"
    environment:
      POSTGRES_USER: ${POSTGRES_USER:-todoapp}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-todoapp}
      POSTGRES_DB: ${POSTGRES_DB:-todoapp}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    networks:
      - todoapp
    healthcheck:
      test:
        [
          "CMD-SHELL",
          "pg_isready -U ${POSTGRES_USER:-todoapp} -d ${POSTGRES_DB:-todoapp}",
        ]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 5s

volumes:
  postgres_data:

networks:
  todoapp:
    driver: bridge
```

### `.env` Values Required (from Story 1.1 — verify they match)

```bash
DATABASE_URL=postgresql+asyncpg://todoapp:todoapp@db:5432/todoapp
BACKEND_PORT=8000
VITE_API_URL=http://localhost:8000
FRONTEND_PORT=5173
POSTGRES_USER=todoapp
POSTGRES_PASSWORD=todoapp
POSTGRES_DB=todoapp
```

All variables have fallback defaults in `docker-compose.yml` (`:-value` syntax) so the stack runs even without a `.env` file.

### HMR (Hot Module Replacement) in Docker

Vite HMR works over a WebSocket. When running inside Docker with `--host`, the WebSocket connects to `ws://localhost:5173` from the browser. This should work out of the box.

If HMR does not connect (common on some Linux hosts), add this to `frontend/vite.config.ts`:

```ts
export default defineConfig({
  server: {
    host: true,
    port: 5173,
    watch: {
      usePolling: true, // needed on some Docker/WSL setups
    },
  },
})
```

Only add this if HMR is broken — don't add it preemptively.

### Volume Mounts Enable Dev-Mode Reload

The Compose config mounts source directories into running containers:
- `./backend/app:/app/app` → Uvicorn `--reload` watches this and restarts on changes
- `./frontend/src:/app/src` → Vite HMR watches this and updates the browser

This means you can edit code locally and see changes without rebuilding the image.

### What Happens on `docker compose up` (startup sequence)

1. `db` starts — PostgreSQL initializes (30–60s first run, ~5s after)
2. `db` health check passes (`pg_isready`) — Docker marks it `healthy`
3. `backend` starts — Uvicorn boots, app imports run, `/health` endpoint available
4. `backend` health check passes — Docker marks it `healthy`
5. `frontend` starts — Vite dev server starts, React app served
6. All containers healthy — `docker ps` shows `(healthy)` for all three

**First run warning:** PostgreSQL initialization takes longer on first run (creating the data directory). Backend may retry its health check 2–3 times before db is ready — this is normal.

### What This Story Does NOT Include

- Alembic migration setup — Story 1.3 adds `alembic/versions/001_create_todos_table.py` and wires auto-migrate on backend startup
- Compose test profile (`--profile test`) — Story 1.4 adds the test database profile
- CORS configuration — Story 1.4 adds CORS middleware to `main.py`
- Full `/health` endpoint with DB check — Story 1.4 implements this

At the end of this story, the backend `/health` endpoint returns `{"status": "ok"}` (the stub from Story 1.1). The DB container runs but the backend does not connect to it yet — that wiring is Story 1.3.

### Files Modified in This Story

| File | Action | Notes |
|------|--------|-------|
| `backend/Dockerfile` | REPLACE stub | Full multi-stage implementation |
| `frontend/Dockerfile` | REPLACE stub | Full multi-stage implementation |
| `docker-compose.yml` | REPLACE stub | Full service definitions |
| `frontend/vite.config.ts` | UPDATE (if needed) | Add `server.host: true` only if HMR fails |

### Project Structure Notes

No new directories created. This story only fills in files created as stubs in Story 1.1.

### References

- Architecture spec — infrastructure decisions: [Source: _bmad-output/planning-artifacts/architecture.md#Infrastructure & Deployment]
- Architecture spec — Docker Compose three services: [Source: _bmad-output/planning-artifacts/architecture.md#Selected Approach: Manual Scaffold per Layer]
- Architecture spec — CORS origin: [Source: _bmad-output/planning-artifacts/architecture.md#API & Communication Patterns]
- Architecture spec — data flow and network boundary: [Source: _bmad-output/planning-artifacts/architecture.md#Data Flow]
- Epics file — AR-2 (Docker Compose), AR-15 (multi-stage + non-root), AR-16 (networking + volumes + profiles), AR-17 (health check endpoint + logs): [Source: _bmad-output/planning-artifacts/epics.md#Additional Requirements]
- Epics file — Story 1.2 acceptance criteria: [Source: _bmad-output/planning-artifacts/epics.md#Story 1.2: Containerize with Docker Compose]
- PRD — FR-7.2 (data durability via Docker volume): [Source: _bmad-output/planning-artifacts/prds/prd-TodoApp-2026-05-29/prd.md#F7 — Data Persistence]

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

- Replaced both Dockerfile stubs with full multi-stage builds: builder stage installs deps, runtime stage runs as non-root (`appuser` / `node`).
- Both services have HEALTHCHECK — backend uses `urllib.request` (no curl), frontend uses `wget` (alpine built-in).
- `docker-compose.yml` fully wired: `depends_on` with `condition: service_healthy` ensures correct startup order (db → backend → frontend), named volume `postgres_data` for durability, `todoapp` bridge network for inter-service DNS.
- All env vars use `${VAR:-default}` fallback syntax — stack runs without a `.env` file.
- Task 4 verified manually by user: all containers healthy, `localhost:5173` and `localhost:8000/docs` accessible, clean restart confirmed.

### File List

- `backend/Dockerfile`
- `frontend/Dockerfile`
- `docker-compose.yml`

## Change Log

- 2026-05-29: Story implemented — multi-stage Dockerfiles (non-root), full docker-compose.yml with healthchecks and depends_on. All ACs verified. Status → review.
