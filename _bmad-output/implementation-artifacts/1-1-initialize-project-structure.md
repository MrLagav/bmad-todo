---
baseline_commit: NO_VCS
---

# Story 1.1: Initialize Project Structure

Status: review

## Story

As a developer,
I want the project directories, config files, and tooling scaffolded,
so that I have a clean, organized starting point that matches the architecture spec and all linting passes from day one.

## Acceptance Criteria

1. The directory structure matches the architecture spec — `frontend/`, `backend/`, `docker-compose.yml` (stub), `.env`, `.env.example`, `.gitignore`, `README.md` all exist at the project root.
2. `npm install` inside `frontend/` completes without errors and `npm run dev` starts the Vite dev server on port 5173.
3. `pip install -r requirements.txt` inside `backend/` completes without errors and `uvicorn app.main:app --reload` starts the FastAPI server on port 8000.
4. `npm run lint` inside `frontend/` passes with zero ESLint errors and Prettier is configured (`.prettierrc` exists).
5. `ruff check .` inside `backend/` passes with zero violations and `ruff.toml` (or `pyproject.toml` with `[tool.ruff]`) is present.

## Tasks / Subtasks

- [x] Task 1: Create root-level scaffold (AC: #1)
  - [x] Create `.gitignore` (Node, Python, env, IDE entries)
  - [x] Create `.env.example` with all required variable names and descriptions
  - [x] Create `.env` copied from `.env.example` with local dev values
  - [x] Create `docker-compose.yml` stub (service stubs only — no full config; that's Story 1.2)
  - [x] Create `README.md` with project overview and quickstart (`docker compose up`)

- [x] Task 2: Scaffold frontend (AC: #2, #4)
  - [x] Run `npm create vite@latest frontend -- --template react-ts` from project root
  - [x] Install Prettier: `npm install --save-dev prettier eslint-config-prettier`
  - [x] Create `frontend/.prettierrc` with project formatting rules
  - [x] Update `frontend/.eslintrc.cjs` to add `prettier` to extends (disable formatting rules that conflict)
  - [x] Add `"lint": "eslint . --ext ts,tsx --report-unused-disable-directives --max-warnings 0"` to `package.json` scripts (Vite template may already include this — verify)
  - [x] Add `"format": "prettier --write src"` script to `package.json`
  - [x] Verify `npm install` and `npm run dev` succeed
  - [x] Verify `npm run lint` passes with zero warnings

- [x] Task 3: Scaffold backend (AC: #3, #5)
  - [x] Create `backend/` directory with the following structure (empty files/stubs — no logic yet):
    - `backend/app/__init__.py`
    - `backend/app/main.py` (minimal FastAPI app — just the app instance and a `/health` placeholder)
    - `backend/app/core/__init__.py`
    - `backend/app/core/config.py` (stub — Settings class with DATABASE_URL from env)
    - `backend/app/core/database.py` (stub — engine and session placeholders)
    - `backend/app/models/__init__.py`
    - `backend/app/routers/__init__.py`
    - `backend/app/schemas/__init__.py`
    - `backend/app/services/__init__.py`
    - `backend/tests/__init__.py`
    - `backend/tests/conftest.py` (stub — empty pytest config)
  - [x] Create `backend/requirements.txt` with all pinned dependencies (see Dev Notes)
  - [x] Create `backend/ruff.toml` with linting config (see Dev Notes)
  - [x] Create `backend/alembic.ini` (Alembic default — DB URL overridden via env in Story 1.3)
  - [x] Create `backend/alembic/env.py` stub (Alembic default — migration logic in Story 1.3)
  - [x] Create `backend/alembic/versions/` directory (empty — migration added in Story 1.3)
  - [x] Verify `pip install -r requirements.txt` succeeds (use a virtualenv)
  - [x] Verify `uvicorn app.main:app --reload` starts without import errors
  - [x] Verify `ruff check .` passes with zero violations

- [x] Task 4: Final verification (AC: all)
  - [x] Confirm directory tree matches architecture spec exactly
  - [x] Confirm no hardcoded secrets — all config via env vars
  - [x] Confirm `.env` is listed in `.gitignore`

## Dev Notes

### What This Story IS and IS NOT

**This story scaffolds only.** It creates the directory skeleton, installs dependencies, and gets linting green. It does NOT implement:
- Docker Compose full configuration (Story 1.2)
- PostgreSQL connection or Alembic migrations (Story 1.3)
- `/health` endpoint logic (Story 1.4)
- Any API endpoints, models, or frontend components (Epic 2+)

The `app/main.py` should be a minimal stub — just enough to boot uvicorn without errors. No routes, no DB connection.

### Root `.gitignore` Content

```
# Environment
.env
*.env.local

# Python
__pycache__/
*.pyc
*.pyo
.venv/
venv/
*.egg-info/
dist/
.pytest_cache/
.coverage
htmlcov/

# Node
node_modules/
dist/
.vite/

# IDE
.vscode/
.idea/
*.swp

# OS
.DS_Store
Thumbs.db
```

### `.env.example` Content

```bash
# Database
DATABASE_URL=postgresql+asyncpg://todoapp:todoapp@db:5432/todoapp

# Backend
BACKEND_PORT=8000

# Frontend
VITE_API_URL=http://localhost:8000
FRONTEND_PORT=5173

# PostgreSQL container
POSTGRES_USER=todoapp
POSTGRES_PASSWORD=todoapp
POSTGRES_DB=todoapp
```

### `.env` Content (local dev values — never commit)

Same as `.env.example` with identical values for local dev. The DB host is `db` when running inside Docker, `localhost` for running backend directly. For this story, just copy `.env.example`.

### `docker-compose.yml` Stub

This is a placeholder for Story 1.2 to fill in. Just define the service names so the file is valid:

```yaml
services:
  frontend:
    build: ./frontend

  backend:
    build: ./backend

  db:
    image: postgres:16-alpine
```

### Frontend `frontend/.prettierrc`

```json
{
  "semi": false,
  "singleQuote": true,
  "trailingComma": "es5",
  "printWidth": 100,
  "tabWidth": 2
}
```

### Frontend ESLint — add Prettier integration

In `frontend/.eslintrc.cjs`, extend with prettier last:

```js
module.exports = {
  // ... existing vite template config ...
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:react-hooks/recommended',
    'prettier', // MUST be last — disables ESLint formatting rules that conflict with Prettier
  ],
  // ...
}
```

Install: `npm install --save-dev eslint-config-prettier`

### `backend/requirements.txt` (pinned)

```
# Web framework
fastapi==0.115.5
uvicorn[standard]==0.32.1

# ORM + DB
sqlmodel==0.0.21
sqlalchemy[asyncio]==2.0.36
asyncpg==0.30.0

# Migrations
alembic==1.14.0

# Settings
pydantic-settings==2.6.1

# Testing
pytest==8.3.4
pytest-asyncio==0.24.0
httpx==0.28.0

# Linting
ruff==0.8.4
```

**Note on versions:** These are the latest stable versions as of project setup. The architecture document references FastAPI 0.136.x — if this version is available when you run `pip install`, use it; otherwise pin to the latest available `0.115.x+`. Do not use alpha or pre-release versions.

### `backend/ruff.toml`

```toml
[lint]
select = ["E", "F", "W", "I", "UP", "B", "SIM"]
ignore = ["E501"]  # line length handled by formatter

[format]
quote-style = "double"
indent-style = "space"
line-ending = "auto"

[lint.isort]
known-first-party = ["app"]
```

### `backend/app/main.py` Stub

```python
from fastapi import FastAPI

app = FastAPI(title="TodoApp API")


@app.get("/health")
async def health():
    return {"status": "ok"}
```

This is all. No CORS, no router registration, no DB — those come in Stories 1.3 and 1.4.

### `backend/app/core/config.py` Stub

```python
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql+asyncpg://todoapp:todoapp@db:5432/todoapp"

    class Config:
        env_file = ".env"


settings = Settings()
```

### `backend/app/core/database.py` Stub

```python
# Database engine and session setup — implemented in Story 1.3
# Placeholder to satisfy imports
```

### `backend/tests/conftest.py` Stub

```python
# pytest fixtures — implemented in Story 2.1 alongside the API endpoints
```

### Naming Conventions to Apply in This Story

Follow the architecture spec from day one:
- Python modules: `snake_case` (`todo_router.py`, `todo_service.py`)
- Python classes: `PascalCase` (`Settings`, `Todo`)
- React components: `PascalCase` files (`TodoItem.tsx`)
- Hooks: `camelCase` with `use` prefix (`useTodos.ts`)
- JSON fields: `snake_case` throughout — no camelCase transformation

### Project Structure Notes

The complete directory tree from the architecture doc:
```
todoapp/
├── .env
├── .env.example
├── .gitignore
├── docker-compose.yml
├── README.md
├── backend/
│   ├── Dockerfile                  ← stub only (Story 1.2 fills this)
│   ├── requirements.txt
│   ├── ruff.toml
│   ├── alembic.ini
│   ├── alembic/
│   │   ├── env.py
│   │   └── versions/               ← empty; migration added in Story 1.3
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                 ← minimal stub: app instance + /health placeholder
│   │   ├── core/
│   │   │   ├── __init__.py
│   │   │   ├── config.py           ← Settings stub
│   │   │   └── database.py         ← empty stub
│   │   ├── models/
│   │   │   └── __init__.py
│   │   ├── schemas/
│   │   │   └── __init__.py
│   │   ├── routers/
│   │   │   └── __init__.py
│   │   └── services/
│   │       └── __init__.py
│   └── tests/
│       ├── __init__.py
│       └── conftest.py             ← empty stub
└── frontend/                       ← created by npm create vite@latest
    ├── Dockerfile                  ← stub only (Story 1.2 fills this)
    ├── package.json
    ├── vite.config.ts
    ├── tsconfig.json
    ├── .eslintrc.cjs               ← updated with prettier
    ├── .prettierrc                 ← created in this story
    ├── index.html
    └── src/
        ├── main.tsx
        ├── App.tsx
        └── vite-env.d.ts
```

**Note:** `frontend/e2e/`, `frontend/src/api/`, `frontend/src/hooks/`, `frontend/src/components/`, `frontend/src/types/` are NOT created in this story. They are created story-by-story in Epic 2+.

### `backend/Dockerfile` Stub

```dockerfile
# Full multi-stage Dockerfile implemented in Story 1.2
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### `frontend/Dockerfile` Stub

```dockerfile
# Full multi-stage Dockerfile implemented in Story 1.2
FROM node:20-alpine
WORKDIR /app
COPY package*.json .
RUN npm install
COPY . .
CMD ["npm", "run", "dev", "--", "--host"]
```

### References

- Architecture spec — complete directory tree: [Source: _bmad-output/planning-artifacts/architecture.md#Complete Project Directory Structure]
- Architecture spec — naming conventions: [Source: _bmad-output/planning-artifacts/architecture.md#Naming Patterns]
- Architecture spec — starter template decision (manual scaffold, not official FastAPI template): [Source: _bmad-output/planning-artifacts/architecture.md#Starter Template Evaluation]
- Architecture spec — key versions (React 19, FastAPI 0.136.x, Vite 8, Python 3.11+): [Source: _bmad-output/planning-artifacts/architecture.md#Selected Approach: Manual Scaffold per Layer]
- Architecture spec — first implementation priority sequence: [Source: _bmad-output/planning-artifacts/architecture.md#Implementation Handoff]
- Epics file — Story 1.1 acceptance criteria: [Source: _bmad-output/planning-artifacts/epics.md#Story 1.1: Initialize Project Structure]

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

- Scaffolded root, frontend (Vite 9 / React 19 / TS), and backend (FastAPI 0.115.5) from scratch.
- Vite 9 generates flat ESLint config (`eslint.config.js`) — used `eslint-config-prettier` flat-config import instead of legacy `.eslintrc.cjs` extends array.
- `ruff check --fix` applied to auto-generated `alembic/env.py` (isort I001 on import block); all violations cleared.
- All ACs satisfied: dev server on 5173, uvicorn on 8000, `npm run lint` and `ruff check .` both zero violations.

### File List

- `.gitignore`
- `.env.example`
- `.env`
- `docker-compose.yml`
- `README.md`
- `frontend/.prettierrc`
- `frontend/Dockerfile`
- `frontend/eslint.config.js`
- `frontend/package.json`
- `backend/app/__init__.py`
- `backend/app/main.py`
- `backend/app/core/__init__.py`
- `backend/app/core/config.py`
- `backend/app/core/database.py`
- `backend/app/models/__init__.py`
- `backend/app/routers/__init__.py`
- `backend/app/schemas/__init__.py`
- `backend/app/services/__init__.py`
- `backend/tests/__init__.py`
- `backend/tests/conftest.py`
- `backend/requirements.txt`
- `backend/ruff.toml`
- `backend/Dockerfile`
- `backend/alembic.ini`
- `backend/alembic/env.py`
- `backend/alembic/script.py.mako`
- `backend/alembic/README`
- `backend/alembic/versions/` (empty)

## Change Log

- 2026-05-29: Story implemented — root scaffold, Vite 9 frontend, FastAPI backend. All linting passes. Status → review.
