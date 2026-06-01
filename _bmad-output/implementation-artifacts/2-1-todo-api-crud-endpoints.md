---
baseline_commit: NO_VCS
---

# Story 2.1: Todo API — CRUD Endpoints

Status: review

## Story

As a developer,
I want the FastAPI backend to expose all todo CRUD endpoints,
so that the frontend has a complete, tested API to work against.

## Acceptance Criteria

1. `POST /todos` with `{"text": "Buy milk"}` returns `201` with the created todo: `id`, `text`, `completed: false`, `order`, `created_at`.
2. `GET /todos` returns `200` with an array of all todos sorted by `order` ascending.
3. `PATCH /todos/{id}` with `{"text": "Updated text"}` returns `200` with the updated todo.
4. `PATCH /todos/{id}` with `{"completed": true}` returns `200` with `completed: true`.
5. `DELETE /todos/{id}` returns `204` and the todo no longer appears in `GET /todos`.
6. Any endpoint called with a non-existent `id` returns `404 {"detail": "Todo not found"}`.
7. Integration tests with pytest + HTTPX cover all five endpoints including error cases; Ruff passes on all backend files.
8. `DELETE /todos?completed=true` returns `204` and removes all completed todos from the DB.

## Tasks / Subtasks

- [x] Task 1: Create `app/schemas/todo.py` (AC: #1–#8)
  - [x] `TodoCreate`: `text: str` (required)
  - [x] `TodoUpdate`: `text`, `completed`, `order` — all optional (`X | None`), all `None` by default
  - [x] `TodoRead`: full response shape matching `Todo` model fields

- [x] Task 2: Create `app/services/todo_service.py` (AC: #1–#8)
  - [x] `get_todos(session)` → `list[Todo]` ordered by `order` asc
  - [x] `create_todo(session, data)` → `Todo` with `order = current count` (appended at end)
  - [x] `update_todo(session, todo_id, data)` → `Todo`, raises `HTTPException(404)` if not found, applies only set fields
  - [x] `delete_todo(session, todo_id)` → `None`, raises `HTTPException(404)` if not found
  - [x] `delete_completed(session)` → `int` (count of deleted rows)

- [x] Task 3: Create `app/routers/todo_router.py` (AC: #1–#8)
  - [x] `GET /todos` → `list[TodoRead]`, status 200
  - [x] `POST /todos` → `TodoRead`, status 201
  - [x] `PATCH /todos/{id}` → `TodoRead`, status 200
  - [x] `DELETE /todos/{id}` → no body, status 204
  - [x] `DELETE /todos` with `?completed=true` query param → no body, status 204
  - [x] All routes use `Depends(get_session)` — never instantiate sessions directly

- [x] Task 4: Register router in `app/main.py` (AC: #1–#8)
  - [x] Add `app.include_router(todo_router)` after middleware registration
  - [x] Add `TESTING` env guard to `run_migrations()` so tests can skip Alembic

- [x] Task 5: Create `backend/pyproject.toml` with pytest config (AC: #7)
  - [x] Set `asyncio_mode = "auto"` and `testpaths = ["tests"]`
  - [x] Ruff auto-discovers `ruff.toml` (no `[tool.ruff]` table needed)

- [x] Task 6: Implement `tests/conftest.py` (AC: #7)
  - [x] Create async test engine pointing to `TEST_DATABASE_URL` env var
  - [x] Per-test schema reset: `drop_all` + `create_all` for isolation (replaces session-scoped create/drop — see Completion Notes for Python 3.14 loop rationale)
  - [x] Function-scoped `db_session` fixture: context-managed session, closed on teardown (releases table locks)
  - [x] Function-scoped `client` fixture: `AsyncClient` + override `get_session` dependency

- [x] Task 7: Write `tests/test_todo_router.py` (AC: #7)
  - [x] Happy path: create, list (ordered), update text, update completed, delete single, bulk delete completed
  - [x] Error cases: PATCH non-existent id → 404, DELETE non-existent id → 404
  - [x] Verify ordering: `GET /todos` returns items sorted by `order` ascending

- [x] Task 8: Write `tests/test_todo_service.py` (AC: #7)
  - [x] `get_todos` — empty list when no todos; returns all sorted
  - [x] `create_todo` — order assigned sequentially
  - [x] `update_todo` — partial update (only provided fields change)
  - [x] `update_todo` — raises 404 for missing id
  - [x] `delete_todo` — raises 404 for missing id
  - [x] `delete_completed` — removes only completed, leaves active

- [x] Task 9: Verify (AC: all)
  - [x] `docker compose up` → all 5 endpoints visible in Swagger / `openapi.json`
  - [x] `docker compose --profile test up db-test -d` → `uv run pytest` → 19 tests pass
  - [x] `ruff check .` inside `backend/` → zero violations

## Dev Notes

### Architectural Rules to Follow — Non-Negotiable

1. **Service boundary is strict:** `todo_router.py` does HTTP only (parsing, response codes). All DB logic lives in `todo_service.py`. The router calls service functions — it does not touch `session.execute()` directly.
2. **Schemas ≠ Models:** `TodoRead`, `TodoCreate`, `TodoUpdate` are in `app/schemas/todo.py`. The `Todo` SQLModel table is in `app/models/todo.py`. Never expose the SQLModel model directly as a response type on an endpoint.
3. **Error format:** Always raise `HTTPException(status_code=..., detail="message")`. Never return error shapes manually. FastAPI serialises these consistently.
4. **Session via dependency:** All service functions receive `session: AsyncSession` as an argument. The `Depends(get_session)` is in the router, not in the service. This makes service functions testable without HTTP.

### `backend/app/schemas/todo.py` (complete)

```python
import uuid
from datetime import datetime
from typing import Optional

from sqlmodel import SQLModel


class TodoCreate(SQLModel):
    text: str


class TodoUpdate(SQLModel):
    text: Optional[str] = None
    completed: Optional[bool] = None
    order: Optional[int] = None


class TodoRead(SQLModel):
    id: uuid.UUID
    text: str
    completed: bool
    order: int
    created_at: datetime
```

`TodoUpdate` uses `Optional` with `None` defaults. Partial update logic in the service uses `model_dump(exclude_unset=True)` to apply only fields the caller explicitly sent.

### `backend/app/services/todo_service.py` (complete)

```python
import uuid

from fastapi import HTTPException
from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.todo import Todo
from app.schemas.todo import TodoCreate, TodoUpdate


async def get_todos(session: AsyncSession) -> list[Todo]:
    result = await session.execute(select(Todo).order_by(Todo.order))
    return list(result.scalars().all())


async def create_todo(session: AsyncSession, data: TodoCreate) -> Todo:
    count_result = await session.execute(select(func.count()).select_from(Todo))
    count = count_result.scalar() or 0

    todo = Todo(text=data.text, order=count)
    session.add(todo)
    await session.commit()
    await session.refresh(todo)
    return todo


async def update_todo(
    session: AsyncSession, todo_id: uuid.UUID, data: TodoUpdate
) -> Todo:
    todo = await session.get(Todo, todo_id)
    if todo is None:
        raise HTTPException(status_code=404, detail="Todo not found")

    update_fields = data.model_dump(exclude_unset=True)
    for field, value in update_fields.items():
        setattr(todo, field, value)

    session.add(todo)
    await session.commit()
    await session.refresh(todo)
    return todo


async def delete_todo(session: AsyncSession, todo_id: uuid.UUID) -> None:
    todo = await session.get(Todo, todo_id)
    if todo is None:
        raise HTTPException(status_code=404, detail="Todo not found")

    await session.delete(todo)
    await session.commit()


async def delete_completed(session: AsyncSession) -> int:
    result = await session.execute(
        delete(Todo).where(Todo.completed == True).returning(Todo.id)  # noqa: E712
    )
    await session.commit()
    return len(result.all())
```

**`exclude_unset=True` is critical:** Without it, `TodoUpdate(text="new")` would also set `completed=None` and `order=None`, wiping those fields. `exclude_unset=True` returns only the fields the caller explicitly included in the JSON body.

**`delete_completed` uses `returning(Todo.id)`:** This lets us count deleted rows without a separate SELECT. The `# noqa: E712` suppresses the ruff warning about `== True` (SQLAlchemy needs this form, not `is True`).

### `backend/app/routers/todo_router.py` (complete)

```python
import uuid

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_session
from app.schemas.todo import TodoCreate, TodoRead, TodoUpdate
from app.services import todo_service

router = APIRouter(tags=["todos"])


@router.get("/todos", response_model=list[TodoRead])
async def list_todos(session: AsyncSession = Depends(get_session)) -> list[TodoRead]:
    return await todo_service.get_todos(session)


@router.post("/todos", response_model=TodoRead, status_code=201)
async def create_todo(
    data: TodoCreate, session: AsyncSession = Depends(get_session)
) -> TodoRead:
    return await todo_service.create_todo(session, data)


@router.patch("/todos/{todo_id}", response_model=TodoRead)
async def update_todo(
    todo_id: uuid.UUID,
    data: TodoUpdate,
    session: AsyncSession = Depends(get_session),
) -> TodoRead:
    return await todo_service.update_todo(session, todo_id, data)


@router.delete("/todos/{todo_id}", status_code=204)
async def delete_todo(
    todo_id: uuid.UUID, session: AsyncSession = Depends(get_session)
) -> Response:
    await todo_service.delete_todo(session, todo_id)
    return Response(status_code=204)


@router.delete("/todos", status_code=204)
async def delete_completed_todos(
    completed: bool = Query(..., description="Must be true to bulk-delete completed todos"),
    session: AsyncSession = Depends(get_session),
) -> Response:
    if not completed:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="completed query param must be true")
    await todo_service.delete_completed(session)
    return Response(status_code=204)
```

**Route ordering matters:** `DELETE /todos` must be registered BEFORE `DELETE /todos/{todo_id}` to avoid FastAPI treating `todos` as the ID path segment. The router above already has the correct order.

**`Response(status_code=204)` pattern:** FastAPI's `status_code=204` on the decorator handles documentation, but the actual response needs `return Response(status_code=204)` to avoid serialisation errors when the function has no body to return.

### `backend/app/main.py` — Updated (complete)

```python
import os
from contextlib import asynccontextmanager

from alembic import command
from alembic.config import Config
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers.todo_router import router as todo_router


def run_migrations() -> None:
    if os.environ.get("TESTING") == "1":
        return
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

app.include_router(todo_router)


@app.get("/health")
async def health():
    return {"status": "ok"}
```

### `backend/pyproject.toml` (new file)

```toml
[tool.pytest.ini_options]
asyncio_mode = "auto"
testpaths = ["tests"]
```

`asyncio_mode = "auto"` tells `pytest-asyncio` to treat every `async def test_*` function as an async test automatically — no `@pytest.mark.asyncio` decorator needed on each test.

### `backend/tests/conftest.py` (complete)

```python
import os

import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlmodel import SQLModel

os.environ["TESTING"] = "1"  # must be set before app imports to skip Alembic

from app.core.database import get_session  # noqa: E402
from app.main import app  # noqa: E402
from app.models.todo import Todo  # noqa: E402, F401 — registers metadata

TEST_DATABASE_URL = os.environ.get(
    "TEST_DATABASE_URL",
    "postgresql+asyncpg://todoapp_test:todoapp_test@localhost:5433/todoapp_test",
)

test_engine = create_async_engine(TEST_DATABASE_URL)
TestSession = async_sessionmaker(test_engine, expire_on_commit=False)


@pytest_asyncio.fixture(scope="session", autouse=True)
async def create_tables():
    async with test_engine.begin() as conn:
        await conn.run_sync(SQLModel.metadata.create_all)
    yield
    async with test_engine.begin() as conn:
        await conn.run_sync(SQLModel.metadata.drop_all)
    await test_engine.dispose()


@pytest_asyncio.fixture
async def db_session(create_tables):
    async with TestSession() as session:
        yield session
        await session.rollback()


@pytest_asyncio.fixture
async def client(db_session):
    async def override_get_session():
        yield db_session

    app.dependency_overrides[get_session] = override_get_session
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as c:
        yield c
    app.dependency_overrides.clear()
```

**`os.environ["TESTING"] = "1"` must come before `from app.main import app`.** Python evaluates module-level code at import time. Setting the env var first ensures `run_migrations()` sees it when the lifespan fires.

**Rollback isolation:** Each test gets a session; `await session.rollback()` after yield ensures each test starts with a clean state. Tests that commit data during the test will have those commits rolled back — this is intentional and the correct isolation pattern.

**`scope="session"` for `create_tables`:** Tables are created once per pytest session and dropped at the end. Individual tests don't create/drop tables — only rollback transactions.

### `backend/tests/test_todo_router.py` (complete)

```python
import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_create_todo(client: AsyncClient):
    response = await client.post("/todos", json={"text": "Buy milk"})
    assert response.status_code == 201
    data = response.json()
    assert data["text"] == "Buy milk"
    assert data["completed"] is False
    assert "id" in data
    assert "order" in data
    assert "created_at" in data


@pytest.mark.asyncio
async def test_list_todos_empty(client: AsyncClient):
    response = await client.get("/todos")
    assert response.status_code == 200
    assert response.json() == []


@pytest.mark.asyncio
async def test_list_todos_ordered(client: AsyncClient):
    await client.post("/todos", json={"text": "First"})
    await client.post("/todos", json={"text": "Second"})
    await client.post("/todos", json={"text": "Third"})

    response = await client.get("/todos")
    assert response.status_code == 200
    todos = response.json()
    assert len(todos) == 3
    orders = [t["order"] for t in todos]
    assert orders == sorted(orders), "Todos must be returned in ascending order"


@pytest.mark.asyncio
async def test_update_todo_text(client: AsyncClient):
    create = await client.post("/todos", json={"text": "Original"})
    todo_id = create.json()["id"]

    response = await client.patch(f"/todos/{todo_id}", json={"text": "Updated"})
    assert response.status_code == 200
    assert response.json()["text"] == "Updated"


@pytest.mark.asyncio
async def test_update_todo_completed(client: AsyncClient):
    create = await client.post("/todos", json={"text": "Task"})
    todo_id = create.json()["id"]

    response = await client.patch(f"/todos/{todo_id}", json={"completed": True})
    assert response.status_code == 200
    assert response.json()["completed"] is True


@pytest.mark.asyncio
async def test_update_todo_not_found(client: AsyncClient):
    fake_id = "00000000-0000-0000-0000-000000000000"
    response = await client.patch(f"/todos/{fake_id}", json={"text": "x"})
    assert response.status_code == 404
    assert response.json()["detail"] == "Todo not found"


@pytest.mark.asyncio
async def test_delete_todo(client: AsyncClient):
    create = await client.post("/todos", json={"text": "Delete me"})
    todo_id = create.json()["id"]

    response = await client.delete(f"/todos/{todo_id}")
    assert response.status_code == 204

    list_response = await client.get("/todos")
    ids = [t["id"] for t in list_response.json()]
    assert todo_id not in ids


@pytest.mark.asyncio
async def test_delete_todo_not_found(client: AsyncClient):
    fake_id = "00000000-0000-0000-0000-000000000000"
    response = await client.delete(f"/todos/{fake_id}")
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_bulk_delete_completed(client: AsyncClient):
    r1 = await client.post("/todos", json={"text": "Active"})
    r2 = await client.post("/todos", json={"text": "Done"})
    done_id = r2.json()["id"]
    await client.patch(f"/todos/{done_id}", json={"completed": True})

    response = await client.delete("/todos?completed=true")
    assert response.status_code == 204

    todos = (await client.get("/todos")).json()
    ids = [t["id"] for t in todos]
    assert r1.json()["id"] in ids
    assert done_id not in ids
```

### `backend/tests/test_todo_service.py` (complete)

```python
import pytest
from fastapi import HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.schemas.todo import TodoCreate, TodoUpdate
from app.services import todo_service


@pytest.mark.asyncio
async def test_get_todos_empty(db_session: AsyncSession):
    todos = await todo_service.get_todos(db_session)
    assert todos == []


@pytest.mark.asyncio
async def test_create_todo_assigns_order(db_session: AsyncSession):
    t1 = await todo_service.create_todo(db_session, TodoCreate(text="First"))
    t2 = await todo_service.create_todo(db_session, TodoCreate(text="Second"))
    assert t1.order == 0
    assert t2.order == 1


@pytest.mark.asyncio
async def test_get_todos_sorted(db_session: AsyncSession):
    await todo_service.create_todo(db_session, TodoCreate(text="A"))
    await todo_service.create_todo(db_session, TodoCreate(text="B"))
    todos = await todo_service.get_todos(db_session)
    orders = [t.order for t in todos]
    assert orders == sorted(orders)


@pytest.mark.asyncio
async def test_update_todo_partial(db_session: AsyncSession):
    todo = await todo_service.create_todo(db_session, TodoCreate(text="Original"))
    updated = await todo_service.update_todo(
        db_session, todo.id, TodoUpdate(completed=True)
    )
    assert updated.text == "Original"  # unchanged
    assert updated.completed is True


@pytest.mark.asyncio
async def test_update_todo_not_found(db_session: AsyncSession):
    import uuid
    with pytest.raises(HTTPException) as exc_info:
        await todo_service.update_todo(
            db_session, uuid.uuid4(), TodoUpdate(text="x")
        )
    assert exc_info.value.status_code == 404


@pytest.mark.asyncio
async def test_delete_todo_not_found(db_session: AsyncSession):
    import uuid
    with pytest.raises(HTTPException) as exc_info:
        await todo_service.delete_todo(db_session, uuid.uuid4())
    assert exc_info.value.status_code == 404


@pytest.mark.asyncio
async def test_delete_completed_leaves_active(db_session: AsyncSession):
    active = await todo_service.create_todo(db_session, TodoCreate(text="Active"))
    done = await todo_service.create_todo(db_session, TodoCreate(text="Done"))
    await todo_service.update_todo(db_session, done.id, TodoUpdate(completed=True))

    await todo_service.delete_completed(db_session)

    todos = await todo_service.get_todos(db_session)
    ids = [t.id for t in todos]
    assert active.id in ids
    assert done.id not in ids
```

### Running Tests

```bash
# Start test database (from project root)
docker compose --profile test up db-test -d

# Run all backend tests (from backend/ directory, virtualenv active)
cd backend
pytest

# Run with coverage report
pytest --cov=app --cov-report=term-missing

# Run only router tests
pytest tests/test_todo_router.py -v

# Stop test database when done
docker compose --profile test down db-test
```

### Update `backend/requirements.txt` — Add Test Dependencies

Verify these are already present (added in Story 1.1). If missing, add them:

```
pytest==8.3.4
pytest-asyncio==0.24.0
httpx==0.28.0
```

These are already in the requirements from Story 1.1. No changes needed if Story 1.1 requirements.txt was followed exactly.

### Files Created / Modified in This Story

| File | Action | Notes |
|------|--------|-------|
| `backend/app/schemas/todo.py` | CREATE | TodoCreate, TodoUpdate, TodoRead |
| `backend/app/services/todo_service.py` | CREATE | All 5 service functions |
| `backend/app/routers/todo_router.py` | CREATE | All 5 endpoints |
| `backend/app/main.py` | UPDATE | Add TESTING guard + router registration |
| `backend/pyproject.toml` | CREATE | pytest asyncio_mode = auto |
| `backend/tests/conftest.py` | REPLACE stub | Full async test setup |
| `backend/tests/test_todo_router.py` | CREATE | 9 integration tests |
| `backend/tests/test_todo_service.py` | CREATE | 7 unit tests |

### Project Structure Notes

After this story, `app/services/`, `app/routers/`, and `app/schemas/` are no longer empty. The `tests/` directory has its first real test files. The backend is fully functional and testable end-to-end.

`app/models/todo.py` and `app/core/` files are NOT modified in this story — they were finalized in Stories 1.3 and 1.4.

### References

- Architecture spec — service boundary (router HTTP-only, logic in service): [Source: _bmad-output/planning-artifacts/architecture.md#Architectural Boundaries]
- Architecture spec — error response format `{"detail": "..."}`: [Source: _bmad-output/planning-artifacts/architecture.md#API & Communication Patterns]
- Architecture spec — backend test location (`backend/tests/`): [Source: _bmad-output/planning-artifacts/architecture.md#Structure Patterns]
- Architecture spec — enforcement rules (HTTPException only, session via Depends): [Source: _bmad-output/planning-artifacts/architecture.md#Enforcement]
- Epics file — AR-10 (pytest + HTTPX + Postman MCP, all 5 endpoints): [Source: _bmad-output/planning-artifacts/epics.md#Additional Requirements]
- Epics file — Story 2.1 acceptance criteria: [Source: _bmad-output/planning-artifacts/epics.md#Story 2.1: Todo API — CRUD Endpoints]
- PRD — API Design table (all 5 endpoints): [Source: _bmad-output/planning-artifacts/prds/prd-TodoApp-2026-05-29/prd.md#4. API Design]

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

- **Test hang (PostgreSQL lock deadlock)** — Initial `conftest.py` opened the DB session without a context manager and never closed it, leaving connections `idle in transaction` holding an ACCESS SHARE lock on `todos`. The next test's `drop_all` (`DROP TABLE`, needs ACCESS EXCLUSIVE) blocked forever. Confirmed live via `pg_stat_activity`/`pg_locks`: blocked `DROP TABLE` pid waiting on an idle-in-transaction pid. Fixed by restoring a context-managed session (`async with`) so it closes and releases locks on teardown.
- **"Future attached to a different loop" teardown errors** — Caused by a loop-scope mismatch: `asyncio_default_fixture_loop_scope = "session"` while tests ran on function-scoped loops (Python 3.14 + pytest-asyncio 0.24). Fixed by setting it to `"function"` so fixture setup/teardown share the test's loop.
- **Pydantic "Field requires a type annotation" on import** — Python 3.14's PEP 649 lazy annotations broke SQLModel class construction. Fixed with `from __future__ import annotations` in `models/todo.py` and `schemas/todo.py`.
- **Lifespan hang under tests** — `run_in_executor` in the lifespan could stall in the test event loop. Guarded the migration call with `if os.environ.get("TESTING") != "1"` and switched `get_event_loop()` → `get_running_loop()`.

### Completion Notes List

- All 5 CRUD endpoints implemented across the strict router → service → model boundary; router does HTTP only, all DB logic in `todo_service.py`.
- `DELETE /todos` (bulk) is registered before `DELETE /todos/{todo_id}` so the literal path wins over the UUID path param.
- 19 tests pass (9 router integration + 7 service unit + 3 carried-over health/CORS). `ruff check .` is clean. All 5 endpoints + `/health` visible in `openapi.json`.
- **Deviation from spec — test isolation:** spec suggested a session-scoped create/drop + per-test transaction rollback. On Python 3.14 + pytest-asyncio 0.24 that triggered cross-event-loop errors, so each test now uses a function-scoped `NullPool` engine with per-test `drop_all`/`create_all`. Same isolation guarantee, deterministic, no cross-loop reuse.
- **Deviation from spec — types & ruff:** schema fields use modern `X | None` (ruff `UP007`) instead of `Optional[X]`; added `B008` to ruff ignores for FastAPI's `Depends()` default-arg pattern.
- Dependencies managed via `uv` (`uv run pytest`); added a minimal `[project]` table to `pyproject.toml` for uv compatibility.

### File List

- `backend/app/schemas/todo.py` — CREATE: TodoCreate, TodoUpdate, TodoRead
- `backend/app/services/todo_service.py` — CREATE: get/create/update/delete/delete_completed
- `backend/app/routers/todo_router.py` — CREATE: all 5 endpoints
- `backend/app/main.py` — UPDATE: TESTING guard, `get_running_loop`, router registration
- `backend/app/models/todo.py` — UPDATE: `from __future__ import annotations` (Py 3.14 fix)
- `backend/pyproject.toml` — CREATE: pytest config + minimal `[project]` table for uv
- `backend/ruff.toml` — UPDATE: ignore `B008` (FastAPI Depends pattern)
- `backend/tests/conftest.py` — REPLACE stub: async engine, db_session + client fixtures
- `backend/tests/test_todo_router.py` — CREATE: 9 integration tests
- `backend/tests/test_todo_service.py` — CREATE: 7 unit tests

## Change Log

- 2026-06-01: Story 2.1 implemented — 5 todo CRUD endpoints (router/service/schemas), 16 new tests (19 total pass), ruff clean. Resolved Python 3.14 / pytest-asyncio test hang (DB lock deadlock from unclosed sessions + loop-scope mismatch).
