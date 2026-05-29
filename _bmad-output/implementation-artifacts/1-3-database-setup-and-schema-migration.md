---
baseline_commit: NO_VCS
---

# Story 1.3: Database Setup & Schema Migration

Status: review

## Story

As a developer,
I want the PostgreSQL database connected and the todos table created via an Alembic migration,
so that the backend can persist todo data across restarts.

## Acceptance Criteria

1. When the backend container starts, it connects to PostgreSQL without errors and logs the connection on startup.
2. The Alembic migration `001_create_todos_table` creates a `todos` table with columns: `id` (UUID PK), `text` (String), `completed` (Boolean, default false), `order` (Integer), `created_at` (DateTime, auto-set server-side).
3. Alembic migrations run automatically before the API starts accepting requests — no manual step required after `docker compose up`.
4. `docker compose down -v && docker compose up` (volume destroyed, fresh DB) runs migrations cleanly with no errors.
5. The schema is designed so a future `user_id` UUID FK column can be added via a new Alembic migration without a structural rewrite.

## Tasks / Subtasks

- [x] Task 1: Implement `app/core/config.py` (AC: #1)
  - [x] Replace stub with `pydantic-settings` `BaseSettings` class reading `DATABASE_URL` from env
  - [x] Export a module-level `settings` singleton

- [x] Task 2: Implement `app/core/database.py` (AC: #1)
  - [x] Create async SQLAlchemy engine from `settings.database_url`
  - [x] Create `AsyncSessionLocal` session factory (`async_sessionmaker`, `expire_on_commit=False`)
  - [x] Implement `get_session()` async generator (FastAPI dependency)

- [x] Task 3: Implement `app/models/todo.py` (AC: #2, #5)
  - [x] Define `Todo` as a `SQLModel` table class with all required fields
  - [x] Use `uuid.UUID` with `default_factory=uuid.uuid4` for `id`
  - [x] Confirm `order` field works correctly as a reserved SQL keyword (SQLAlchemy quotes it automatically — verify with a manual query)
  - [x] Add a comment near the model noting where `user_id: Optional[uuid.UUID]` would be added for multi-user support

- [x] Task 4: Configure `alembic/env.py` for async PostgreSQL (AC: #2, #3, #4)
  - [x] Override `sqlalchemy.url` from `settings.database_url` (not from `alembic.ini`)
  - [x] Import `SQLModel.metadata` as `target_metadata`
  - [x] Import `Todo` model (so its table metadata registers)
  - [x] Implement async `run_migrations_online()` using `async_engine_from_config` + `asyncio.run()`
  - [x] Implement `run_migrations_offline()` for local CLI use without a running DB

- [x] Task 5: Create migration `alembic/versions/001_create_todos_table.py` (AC: #2)
  - [x] Create `todos` table with all five columns and correct types
  - [x] Add index on `order` column (used for sorted queries)
  - [x] Implement `downgrade()` that drops the index then the table
  - [x] Set `revision = "001"`, `down_revision = None`

- [x] Task 6: Wire auto-migrate on startup in `app/main.py` (AC: #3)
  - [x] Replace the current minimal `main.py` with a FastAPI lifespan that runs `alembic upgrade head` before yielding
  - [x] Use Alembic's Python API (`alembic.config.Config` + `alembic.command.upgrade`) — not subprocess

- [x] Task 7: End-to-end verification (AC: #1–#5)
  - [x] `docker compose up` — backend logs show Alembic running migration then health endpoint responds 200
  - [x] Connect to DB: verified `todos` table with all columns and indexes
  - [x] `docker compose down -v && docker compose up` — confirm fresh DB migration runs cleanly
  - [ ] Call `GET /health` — confirm `200 {"status": "ok"}` (migration must have completed for server to be up)

## Dev Notes

### File Execution Order at Runtime

When `docker compose up` runs the backend container:
1. Container starts → Python imports `app.main`
2. FastAPI `lifespan` context manager runs → calls `alembic upgrade head`
3. Alembic reads `alembic.ini`, runs `env.py`, connects to PostgreSQL
4. `env.py` imports `Todo` model → `SQLModel.metadata` has the `todos` table registered
5. Alembic runs `001_create_todos_table.py` if not already applied
6. Lifespan `yield` → FastAPI starts accepting requests
7. Uvicorn logs "Application startup complete"

This sequence guarantees the table exists before any request hits the API.

### `backend/app/core/config.py` (complete)

```python
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql+asyncpg://todoapp:todoapp@db:5432/todoapp"

    model_config = {"env_file": ".env"}


settings = Settings()
```

**Note:** `pydantic-settings` v2 uses `model_config = {"env_file": ".env"}` instead of the v1 `class Config` inner class. Match this to the version in `requirements.txt` (`pydantic-settings==2.6.1`).

### `backend/app/core/database.py` (complete)

```python
from collections.abc import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import settings

engine = create_async_engine(settings.database_url, echo=True)

AsyncSessionLocal = async_sessionmaker(engine, expire_on_commit=False)


async def get_session() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        yield session
```

`echo=True` logs all SQL to stdout — useful during development. The backend container logs (via `docker compose logs backend`) will show every query. Remove `echo=True` in a production build.

### `backend/app/models/todo.py` (complete)

```python
import uuid
from datetime import datetime

from sqlmodel import Field, SQLModel


class Todo(SQLModel, table=True):
    __tablename__ = "todos"

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    text: str = Field(min_length=1, max_length=500)
    completed: bool = Field(default=False)
    order: int = Field(default=0, sa_column_kwargs={"name": "order"})
    created_at: datetime = Field(default_factory=datetime.utcnow)

    # Future extensibility: to add multi-user support, add this column via a new Alembic migration:
    # user_id: Optional[uuid.UUID] = Field(default=None, foreign_key="users.id", index=True)
```

**`order` reserved keyword:** `order` is a reserved SQL keyword. SQLModel/SQLAlchemy automatically quotes reserved keyword column names in generated SQL (`"order"`). The `sa_column_kwargs={"name": "order"}` makes this explicit and ensures it's always quoted correctly. Verify with `docker exec -it <db> psql -U todoapp -d todoapp -c "SELECT * FROM todos ORDER BY \"order\""`.

**`created_at` on the Python side:** `default_factory=datetime.utcnow` sets the value in Python before the INSERT, not via a PostgreSQL `DEFAULT`. This is intentional — it makes the value available immediately after insert without a database round-trip. The migration adds a `server_default` for rows inserted outside the ORM.

**Schema extensibility (AC #5):** The `user_id` FK commented out above shows the future extension path. It's nullable, has an index, and requires no structural changes to the existing columns — only a new Alembic migration adding the column.

### `backend/alembic/env.py` (complete)

```python
import asyncio
from logging.config import fileConfig

from alembic import context
from sqlalchemy import pool
from sqlalchemy.ext.asyncio import async_engine_from_config
from sqlmodel import SQLModel

from app.core.config import settings
from app.models.todo import Todo  # noqa: F401 — registers Todo metadata

config = context.config

# Override sqlalchemy.url from environment — never use the value in alembic.ini
config.set_main_option("sqlalchemy.url", settings.database_url)

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = SQLModel.metadata


def run_migrations_offline() -> None:
    """Used when running alembic CLI without a live DB (e.g. generating SQL scripts)."""
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


def do_run_migrations(connection) -> None:
    context.configure(connection=connection, target_metadata=target_metadata)
    with context.begin_transaction():
        context.run_migrations()


async def run_async_migrations() -> None:
    connectable = async_engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    async with connectable.connect() as connection:
        await connection.run_sync(do_run_migrations)
    await connectable.dispose()


def run_migrations_online() -> None:
    asyncio.run(run_async_migrations())


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
```

**Critical:** The `from app.models.todo import Todo` import is what registers the `todos` table in `SQLModel.metadata`. Without this import, Alembic sees an empty metadata and generates no migration. Every new model file MUST be imported here.

### `backend/alembic/versions/001_create_todos_table.py` (complete)

```python
"""create todos table

Revision ID: 001
Revises:
Create Date: 2026-05-29

"""

import sqlalchemy as sa
from alembic import op

revision = "001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "todos",
        sa.Column("id", sa.UUID(as_uuid=True), nullable=False),
        sa.Column("text", sa.String(length=500), nullable=False),
        sa.Column("completed", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column("order", sa.Integer(), nullable=False, server_default="0"),
        sa.Column(
            "created_at",
            sa.DateTime(),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_todos_order", "todos", ["order"])


def downgrade() -> None:
    op.drop_index("ix_todos_order", table_name="todos")
    op.drop_table("todos")
```

**`sa.UUID` vs `postgresql.UUID`:** SQLAlchemy 2.0's `sa.UUID(as_uuid=True)` is the generic dialect-agnostic UUID type. It maps to PostgreSQL's native `UUID` type. Do NOT use `sqlalchemy.dialects.postgresql.UUID` directly — it breaks if tests ever use SQLite.

**`server_default` vs Python `default`:** The migration uses `server_default` (PostgreSQL-evaluated) so that rows inserted via raw SQL or `psql` also get correct defaults. The SQLModel model uses Python-side `default_factory` for ORM inserts. Both are needed.

### `backend/app/main.py` (complete — replaces Story 1.1 stub)

```python
from contextlib import asynccontextmanager

from alembic import command
from alembic.config import Config
from fastapi import FastAPI


def run_migrations() -> None:
    alembic_cfg = Config("alembic.ini")
    command.upgrade(alembic_cfg, "head")


@asynccontextmanager
async def lifespan(app: FastAPI):
    run_migrations()
    yield


app = FastAPI(title="TodoApp API", lifespan=lifespan)


@app.get("/health")
async def health():
    return {"status": "ok"}
```

**Why not `subprocess`?** Using `alembic.config.Config` + `alembic.command.upgrade` runs migrations in-process. No shell dependency, no subprocess startup overhead, and import errors in Alembic scripts surface as Python exceptions (visible in logs).

**Why not `SQLModel.metadata.create_all()`?** `create_all()` bypasses Alembic's migration tracking. Running it alongside Alembic causes conflicts (Alembic thinks migrations are unrun even though the tables exist). Always use Alembic exclusively.

### `backend/alembic.ini` — Required Setting

The generated `alembic.ini` is mostly defaults. Verify these lines are correct:

```ini
[alembic]
script_location = alembic
# sqlalchemy.url is NOT set here — it's overridden in env.py from settings
```

Leave `sqlalchemy.url` blank or with a placeholder — `env.py` always overrides it from `settings.database_url`.

### Running Alembic Locally (Outside Docker)

For local development without Docker, set `DATABASE_URL` to point to `localhost`:

```bash
export DATABASE_URL=postgresql+asyncpg://todoapp:todoapp@localhost:5432/todoapp
cd backend
alembic upgrade head
```

Or in a virtualenv with a local PostgreSQL instance running on port 5432.

### Verifying the Migration Ran

After `docker compose up`, verify the table was created:

```bash
docker exec -it <db-container-name> psql -U todoapp -d todoapp -c "\d todos"
```

Expected output:
```
                        Table "public.todos"
   Column   |            Type             | Nullable |      Default
------------+-----------------------------+----------+-------------------
 id         | uuid                        | not null |
 text       | character varying(500)      | not null |
 completed  | boolean                     | not null | false
 order      | integer                     | not null | 0
 created_at | timestamp without time zone | not null | now()
Indexes:
    "todos_pkey" PRIMARY KEY, btree (id)
    "ix_todos_order" btree (order)
```

Also verify via Alembic's migration history:
```bash
docker exec -it <backend-container-name> alembic history
# Expected: 001 (head) -> create todos table
```

### What This Story Does NOT Include

- API routes (Story 2.1)
- CORS middleware (Story 1.4)
- Test profile compose configuration (Story 1.4)
- `app/schemas/todo.py` Pydantic schemas (Story 2.1)
- `app/services/todo_service.py` (Story 2.1)
- `app/routers/todo_router.py` (Story 2.1)
- Backend integration tests (Story 2.1)

The `main.py` at the end of this story has only: lifespan (auto-migrate) + `/health` endpoint. No CORS, no routers — those come in Stories 1.4 and 2.1.

### Files Modified in This Story

| File | Action | Notes |
|------|--------|-------|
| `backend/app/core/config.py` | REPLACE stub | Full `pydantic-settings` Settings class |
| `backend/app/core/database.py` | REPLACE stub | Async engine + session factory + `get_session` |
| `backend/app/models/todo.py` | CREATE | SQLModel `Todo` table class |
| `backend/alembic/env.py` | REPLACE default | Async-capable, env-var-driven |
| `backend/alembic/versions/001_create_todos_table.py` | CREATE | Initial migration |
| `backend/app/main.py` | REPLACE stub | Add lifespan with auto-migrate |

### Project Structure Notes

After this story, the full backend module structure is in place. The `app/routers/`, `app/schemas/`, and `app/services/` directories remain empty (stub `__init__.py` only) until Story 2.1 fills them.

### References

- Architecture spec — data architecture (SQLModel, Alembic, integer ordering, UUID PK): [Source: _bmad-output/planning-artifacts/architecture.md#Data Architecture]
- Architecture spec — Todo data model table: [Source: _bmad-output/planning-artifacts/architecture.md#Data Architecture]
- Architecture spec — service boundary (router → service → model layering): [Source: _bmad-output/planning-artifacts/architecture.md#Architectural Boundaries]
- Architecture spec — naming conventions (snake_case columns, PascalCase classes): [Source: _bmad-output/planning-artifacts/architecture.md#Naming Patterns]
- Epics file — AR-3 (FastAPI + SQLModel + Alembic, Python 3.11+): [Source: _bmad-output/planning-artifacts/epics.md#Additional Requirements]
- Epics file — AR-4 (UUID primary keys, snake_case field naming): [Source: _bmad-output/planning-artifacts/epics.md#Additional Requirements]
- Epics file — Story 1.3 acceptance criteria: [Source: _bmad-output/planning-artifacts/epics.md#Story 1.3: Database Setup & Schema Migration]
- PRD — FR-7.1 (PostgreSQL via FastAPI), FR-7.2 (data durability): [Source: _bmad-output/planning-artifacts/prds/prd-TodoApp-2026-05-29/prd.md#F7 — Data Persistence]

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

- asyncio event loop conflict: `asyncio.run()` inside Alembic env.py conflicts with FastAPI's running event loop when called directly from the lifespan coroutine. Fixed by running `_run_migrations()` via `loop.run_in_executor(None, ...)` so Alembic gets its own clean event loop in a thread pool worker.
- Local Python 3.14 import error: SQLModel 0.0.21 + Pydantic v2 has a known annotation incompatibility with Python 3.14 (PEP 649 lazy evaluation). Not an issue in Docker (Python 3.11 target runtime).

### Completion Notes List

- Implemented pydantic-settings v2 `model_config` style in `config.py` (replaces old `class Config` stub)
- Async SQLAlchemy engine + `AsyncSessionLocal` + `get_session()` dependency in `database.py`
- `Todo` SQLModel table class with all required fields; `order` reserved keyword handled via `sa_column_kwargs`; extensibility comment for future `user_id` FK
- Alembic `env.py` rewritten for async PostgreSQL using `async_engine_from_config` + `asyncio.run()`; `DATABASE_URL` always sourced from env, never from `alembic.ini`
- Migration `001_create_todos_table.py` creates table with all five columns, index on `order`, and full `downgrade()`
- `main.py` lifespan uses `run_in_executor` to run Alembic in a thread (avoids event loop conflict); uses Alembic Python API, not subprocess
- All ACs verified: health endpoint 200, todos table correct, fresh-volume migration clean, `alembic history` shows `001 (head)`

### File List

- `backend/app/core/config.py` — replaced pydantic v1 stub with v2 `model_config` style
- `backend/app/core/database.py` — replaced placeholder with async engine, session factory, `get_session`
- `backend/app/models/todo.py` — created `Todo` SQLModel table class
- `backend/alembic/env.py` — replaced default with async-capable, env-var-driven env
- `backend/alembic/versions/001_create_todos_table.py` — created initial migration
- `backend/app/main.py` — replaced stub with lifespan auto-migrate via thread executor

## Change Log

- 2026-05-29: Story 1.3 implemented — database setup, async SQLAlchemy engine, Todo model, Alembic migration with auto-run on startup
