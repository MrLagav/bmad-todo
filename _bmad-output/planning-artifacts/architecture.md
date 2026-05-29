---
stepsCompleted: [1, 2, 3, 4, 5, 6, 7, 8]
lastStep: 8
status: 'complete'
completedAt: '2026-05-29'
inputDocuments:
  - _bmad-output/planning-artifacts/prds/prd-TodoApp-2026-05-29/prd.md
workflowType: 'architecture'
project_name: 'TodoApp'
user_name: 'Braveen'
date: '2026-05-29'
---

# Architecture Decision Document

_This document builds collaboratively through step-by-step discovery. Sections are appended as we work through each architectural decision together._

## Project Context Analysis

### Requirements Overview

**Functional Requirements:**
13 FRs across 7 groups covering the full task lifecycle: create, view, inline-edit, toggle complete, delete (single and bulk), drag-and-drop reorder (persisted), and visual status differentiation. UI must handle empty, loading, and error states gracefully across desktop and mobile viewports.

**Non-Functional Requirements:**
- Performance: UI interactions feel instantaneous via optimistic updates; API < 200ms locally
- Maintainability: single-command startup; 30-minute onboarding for a new developer
- Reliability: data durable across container restarts; graceful error handling both sides
- Extensibility: API stateless and user-agnostic; auth must be addable without rewrite
- Quality: ≥ 80% test coverage; Ruff (backend), ESLint + Prettier (frontend)

**Scale & Complexity:**
- Primary domain: Full-stack web (React SPA + FastAPI REST + PostgreSQL)
- Complexity level: Low
- Estimated architectural components: 4 (React frontend, FastAPI backend, PostgreSQL DB, Docker Compose infra)

### Technical Constraints & Dependencies

- Stack is fixed: React, FastAPI (Python), PostgreSQL, Docker Compose
- Local deployment only — no cloud, no CDN, no external auth provider
- Single user — no session management, no JWT, no middleware for identity
- DB schema must accommodate a future `user_id` FK without structural rewrite

### Cross-Cutting Concerns Identified

- **Optimistic UI state**: frontend manages local state, syncs with backend asynchronously
- **Error boundaries**: both client (UI error states) and server (structured JSON errors) must handle failures gracefully
- **Persistent ordering**: todo `order` field requires a strategy (integer index vs fractional indexing)
- **Docker networking**: frontend, backend, and DB must communicate correctly within Compose network
- **Test coverage**: both layers require ≥ 80% coverage — test setup is an architectural concern, not an afterthought

## Starter Template Evaluation

### Primary Technology Domain

Full-stack web (React SPA + FastAPI REST API + PostgreSQL + Docker Compose).
Stack is fixed — starter evaluation focuses on scaffolding approach per layer.

### Starter Options Considered

| Option | Notes |
|--------|-------|
| Official FastAPI full-stack template | Includes JWT auth, email recovery, Traefik — significant out-of-scope surface to strip |
| Manual scaffold (Vite + FastAPI manual structure) | Clean, minimal, matches the "no unnecessary surface area" ethos |

**Decision: Manual scaffold.** The official template's auth and infra opinions conflict with the explicit v1 out-of-scope list.

### Selected Approach: Manual Scaffold per Layer

**Frontend initialization:**

```bash
npm create vite@latest frontend -- --template react-ts
```

**Architectural decisions provided:**
- React 19 + TypeScript
- Vite 8 (build tool + dev server with HMR)
- ESLint pre-configured

**Backend structure (manual):**

```
backend/
├── app/
│   ├── main.py
│   ├── routers/
│   ├── schemas/
│   ├── models/
│   ├── services/
│   └── core/
├── tests/
├── requirements.txt
└── Dockerfile
```

**Key versions:**
- FastAPI 0.136.x
- SQLAlchemy 2.0+ (async)
- Alembic (migrations)
- Python 3.11+

**Docker Compose wires three services:**
- `frontend` (Vite dev server, port 5173)
- `backend` (FastAPI/Uvicorn, port 8000)
- `db` (PostgreSQL, port 5432, with named volume for persistence)

### Testing Strategy

#### Frontend

| Layer | Tool | When |
|-------|------|------|
| Unit / component | Jest + React Testing Library | Written as each component is built |
| E2E browser | Playwright (via Playwright MCP) | Covers core flows (see below) |
| Debug / inspect | Chrome DevTools MCP | During development for DOM and network inspection |

**Playwright E2E coverage required:**
- Create a todo
- Complete a todo (toggle)
- Delete a todo
- Empty state (no todos)
- Error handling (API failure)

#### Backend

| Layer | Tool | When |
|-------|------|------|
| Unit | pytest | Written alongside each service/function |
| Integration (API contracts) | pytest + HTTPX (FastAPI TestClient) + Postman MCP | Written as each endpoint is built |

**Integration test coverage required:** All 5 API endpoints (`GET /todos`, `POST /todos`, `PATCH /todos/{id}`, `DELETE /todos/{id}`, `DELETE /todos?completed=true`).

#### Coverage Target

≥ 80% on core business logic — both layers (per NFR-5.3).

**Note:** Project scaffolding, Docker Compose wiring, and test framework setup should be the first implementation story.

## Core Architectural Decisions

### Decision Priority Analysis

**Critical (block implementation):**
- ORM and data modeling approach
- Todo ordering strategy
- Frontend state management
- Drag-and-drop library

**Important (shape architecture):**
- HTTP client
- CORS configuration
- API documentation

**Deferred (post-v1):**
- API versioning prefix (add when external consumers exist)
- Authentication / user_id FK
- Routing (no multiple views in v1)

### Data Architecture

**ORM: SQLModel**
Unified Pydantic + SQLAlchemy model — one class serves as both the DB table definition and the API schema. Reduces boilerplate and is idiomatic for FastAPI. Async session via SQLAlchemy 2.0 engine.

**Migrations: Alembic**
Standard migration tool for SQLAlchemy-based projects. DB schema changes tracked as versioned migration scripts.

**Todo ordering: Integer position**
Each todo has an `order: int` field (0-indexed). On drag-and-drop reorder, affected rows are updated with new positions. Correct approach at single-user scale — fractional indexing is unnecessary complexity.

**DB schema extensibility:**
The `todos` table does not include a `user_id` column in v1, but the schema is designed so adding a nullable `user_id` FK in a future Alembic migration requires no structural rewrite.

**Todo data model:**

| Field | Type | Notes |
|-------|------|-------|
| `id` | UUID / int | Primary key |
| `text` | String | Task description |
| `completed` | Boolean | Default false |
| `order` | Integer | Drag-and-drop position |
| `created_at` | DateTime | Auto-set on insert |

### API & Communication Patterns

**API routes:** No versioning prefix in v1 (`/todos`, not `/api/v1/todos`). Add prefix when external consumers exist.

**CORS:** FastAPI CORS middleware configured to allow `http://localhost:5173` (Vite dev server origin only).

**API documentation:** FastAPI OpenAPI auto-docs enabled at `/docs` (Swagger UI). Useful for development and integration testing.

**Error responses:** Structured JSON body on all errors:
```json
{ "detail": "human-readable message" }
```
Standard FastAPI error format — consistent with HTTPException pattern.

### Frontend Architecture

**Server state: TanStack Query (React Query)**
Handles caching, background sync, loading and error states, and optimistic updates. Pairs directly with the REST API surface. Eliminates hand-rolled useEffect/useState fetch logic.

**Drag-and-drop: dnd-kit**
Actively maintained, accessible, composable, React 19 compatible. Drag end handler calls `PATCH /todos/{id}` to persist new order.

**HTTP client: Axios**
Configured with a base URL pointing to the FastAPI backend (`http://localhost:8000`). Automatic JSON handling and consistent error objects across all API calls.

**Routing:** None in v1 — single-page app with no multiple views.

**Component structure:** Feature-based folders under `src/`:
```
src/
├── components/
│   ├── TodoList/
│   ├── TodoItem/
│   ├── AddTodo/
│   └── common/
├── hooks/
├── api/
└── types/
```

### Infrastructure & Deployment

**Local only:** Docker Compose with three services — `frontend`, `backend`, `db`.

**Environment config:** `.env` file at project root, loaded by Docker Compose. Backend reads DB connection string; frontend reads API base URL via Vite env vars (`VITE_API_URL`).

**Logging:** Stdout only — no external logging service in v1.

**CI/CD:** None in v1 — local development only.

### Decision Impact Analysis

**Implementation sequence:**
1. Docker Compose + service scaffolding
2. PostgreSQL schema + Alembic setup
3. FastAPI routes + SQLModel models
4. React app + Axios + TanStack Query setup
5. dnd-kit integration + order persistence
6. Test suites (pytest, Jest, Playwright)

**Cross-component dependencies:**
- TanStack Query optimistic updates depend on Axios response shape — keep error format consistent
- dnd-kit reorder triggers `PATCH /todos/{id}` — order field must exist on the model before this story starts
- CORS must be configured before any frontend → backend call works in Docker Compose

## Implementation Patterns & Consistency Rules

### Naming Patterns

**Database (PostgreSQL / SQLModel):**
- Tables: `snake_case` plural — `todos`
- Columns: `snake_case` — `created_at`, `completed`, `order`
- Primary key: `id` (integer, auto-increment)
- Future FK convention: `{entity}_id` — e.g. `user_id`

**API endpoints:**
- Plural nouns, no versioning prefix — `/todos`, `/todos/{id}`
- Path parameters: `{id}` (FastAPI convention)
- Query parameters: `snake_case` — `?completed=true`

**Backend Python files:**
- Modules: `snake_case` — `todo_router.py`, `todo_service.py`, `todo_model.py`
- Functions: `snake_case` — `get_todos()`, `create_todo()`
- Classes: `PascalCase` — `Todo`, `TodoCreate`, `TodoUpdate`

**Frontend TypeScript files:**
- React components: `PascalCase` files and names — `TodoItem.tsx`, `TodoList.tsx`
- Hooks: `camelCase` with `use` prefix — `useTodos.ts`, `useDragAndDrop.ts`
- API layer: `camelCase` — `todosApi.ts`
- Types/interfaces: `PascalCase` — `Todo`, `CreateTodoPayload`

**JSON field naming:** `snake_case` throughout — FastAPI/Pydantic default, no transformation layer. Frontend uses `todo.created_at`, `todo.completed` etc. directly.

### Structure Patterns

**Backend test location:** `backend/tests/` — separate directory, mirrors `app/` structure
```
tests/
├── test_todo_router.py
├── test_todo_service.py
└── conftest.py
```

**Frontend test location:** Co-located with component
```
components/TodoItem/
├── TodoItem.tsx
├── TodoItem.test.tsx
└── index.ts
```

**Playwright E2E tests:** `frontend/e2e/` — separate from unit tests
```
e2e/
├── todo-create.spec.ts
├── todo-complete.spec.ts
├── todo-delete.spec.ts
├── empty-state.spec.ts
└── error-handling.spec.ts
```

### Format Patterns

**API response format:** Direct — no wrapper object
```json
[{ "id": 1, "text": "Buy milk", "completed": false, "order": 0, "created_at": "..." }]
```

**Error response format:** FastAPI default
```json
{ "detail": "Todo not found" }
```

**Date format:** ISO 8601 strings — `"2026-05-29T10:00:00Z"`

### Communication Patterns

**Optimistic updates (TanStack Query pattern):**
```
onMutate → update cache → onError → rollback cache → onSettled → refetch
```
All mutations follow this three-handler pattern consistently.

**API client:** Single Axios instance in `src/api/client.ts` with `baseURL` from `VITE_API_URL`. All API functions import from this instance — never create a second Axios instance.

### Process Patterns

**Backend error handling:** Raise `HTTPException` with `status_code` and `detail`. Never return error shapes manually — always use FastAPI's exception system.

**Frontend error handling:** TanStack Query `error` state drives UI error display. Never catch-and-swallow API errors — let them surface to the query error state.

**Loading states:** Use TanStack Query's `isLoading` / `isPending` directly. Do not create parallel loading state in `useState`.

**Empty state:** Detected client-side when `todos.length === 0` after a successful fetch (not during loading).

### Enforcement — All agents MUST:
- Use the single Axios instance from `src/api/client.ts`
- Follow the three-handler optimistic update pattern for all mutations
- Raise `HTTPException` (never manual error dicts) in backend
- Co-locate frontend unit tests with their component
- Place Playwright E2E tests in `frontend/e2e/`
- Use TanStack Query states for loading/error — no parallel useState

## Project Structure & Boundaries

### Complete Project Directory Structure

```
todoapp/
├── .env                          # DB URL, ports — loaded by Docker Compose
├── .env.example
├── .gitignore
├── docker-compose.yml
├── README.md
│
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── alembic.ini
│   ├── alembic/
│   │   ├── env.py
│   │   └── versions/
│   │       └── 001_create_todos_table.py
│   ├── app/
│   │   ├── main.py               # FastAPI app init, CORS, router registration
│   │   ├── core/
│   │   │   ├── config.py         # Settings (DB URL from env)
│   │   │   └── database.py       # Async SQLAlchemy engine + session
│   │   ├── models/
│   │   │   └── todo.py           # SQLModel table definition (Todo)
│   │   ├── schemas/
│   │   │   └── todo.py           # TodoCreate, TodoUpdate, TodoRead (Pydantic)
│   │   ├── routers/
│   │   │   └── todo_router.py    # All 5 /todos endpoints
│   │   └── services/
│   │       └── todo_service.py   # Business logic (CRUD, reorder, bulk delete)
│   └── tests/
│       ├── conftest.py           # pytest fixtures, test DB setup
│       ├── test_todo_router.py   # Integration tests — all 5 endpoints
│       └── test_todo_service.py  # Unit tests — service layer
│
└── frontend/
    ├── Dockerfile
    ├── package.json
    ├── vite.config.ts
    ├── tsconfig.json
    ├── .eslintrc.cjs
    ├── .prettierrc
    ├── index.html
    ├── e2e/                      # Playwright E2E tests
    │   ├── playwright.config.ts
    │   ├── todo-create.spec.ts
    │   ├── todo-complete.spec.ts
    │   ├── todo-delete.spec.ts
    │   ├── empty-state.spec.ts
    │   └── error-handling.spec.ts
    └── src/
        ├── main.tsx              # React entry point, QueryClientProvider
        ├── App.tsx               # Root component
        ├── api/
        │   ├── client.ts         # Single Axios instance (baseURL from VITE_API_URL)
        │   └── todos.ts          # All API functions (getTodos, createTodo, etc.)
        ├── types/
        │   └── todo.ts           # Todo, CreateTodoPayload, UpdateTodoPayload
        ├── hooks/
        │   ├── useTodos.ts       # TanStack Query — GET /todos
        │   ├── useCreateTodo.ts  # Mutation — POST /todos
        │   ├── useUpdateTodo.ts  # Mutation — PATCH /todos/{id}
        │   ├── useDeleteTodo.ts  # Mutation — DELETE /todos/{id}
        │   └── useBulkDelete.ts  # Mutation — DELETE /todos?completed=true
        └── components/
            ├── AddTodo/
            │   ├── AddTodo.tsx           # FR-1.1: Create todo input
            │   ├── AddTodo.test.tsx
            │   └── index.ts
            ├── TodoList/
            │   ├── TodoList.tsx          # FR-1.2, F2: List + dnd-kit drag context
            │   ├── TodoList.test.tsx
            │   └── index.ts
            ├── TodoItem/
            │   ├── TodoItem.tsx          # FR-1.3, 1.4, 1.5, F4: Edit, toggle, delete
            │   ├── TodoItem.test.tsx
            │   └── index.ts
            ├── BulkActions/
            │   ├── BulkActions.tsx       # FR-3.1: Clear completed button
            │   ├── BulkActions.test.tsx
            │   └── index.ts
            └── common/
                ├── EmptyState/
                │   ├── EmptyState.tsx    # FR-6.1
                │   └── EmptyState.test.tsx
                ├── LoadingSpinner/
                │   ├── LoadingSpinner.tsx # FR-6.2
                │   └── LoadingSpinner.test.tsx
                └── ErrorMessage/
                    ├── ErrorMessage.tsx   # FR-6.3
                    └── ErrorMessage.test.tsx
```

### Architectural Boundaries

**API boundary:** Frontend ↔ Backend via HTTP only. No direct DB access from frontend. Axios instance in `src/api/client.ts` is the single crossing point.

**Service boundary:** `todo_router.py` handles HTTP concerns only (request parsing, response serialisation, status codes). All business logic lives in `todo_service.py`.

**Data boundary:** SQLModel models in `app/models/` define the DB schema. Pydantic schemas in `app/schemas/` define the API contract. They are separate — models are not exposed directly on endpoints.

**State boundary:** TanStack Query owns all server state. Component local state (`useState`) is used only for UI-only state (e.g. inline edit mode toggle). No server state in `useState`.

### Requirements to Structure Mapping

| FR | Component / File |
|----|-----------------|
| FR-1.1 Create | `AddTodo.tsx`, `useCreateTodo.ts`, `todo_service.py:create_todo()` |
| FR-1.2 View | `TodoList.tsx`, `useTodos.ts`, `todo_service.py:get_todos()` |
| FR-1.3 Inline edit | `TodoItem.tsx`, `useUpdateTodo.ts`, `todo_service.py:update_todo()` |
| FR-1.4 Toggle complete | `TodoItem.tsx`, `useUpdateTodo.ts`, `todo_service.py:update_todo()` |
| FR-1.5 Delete | `TodoItem.tsx`, `useDeleteTodo.ts`, `todo_service.py:delete_todo()` |
| FR-2.1 Drag-and-drop | `TodoList.tsx` (dnd-kit context), `useUpdateTodo.ts` |
| FR-2.2 Persist order | `todo_service.py:reorder_todos()`, `PATCH /todos/{id}` |
| FR-3.1 Bulk clear | `BulkActions.tsx`, `useBulkDelete.ts`, `todo_service.py:delete_completed()` |
| FR-4.1 Visual status | `TodoItem.tsx` (CSS class on `completed` field) |
| FR-5.1 Responsive | CSS in component files |
| FR-6.1 Empty state | `EmptyState.tsx` (rendered by `TodoList` when `todos.length === 0`) |
| FR-6.2 Loading state | `LoadingSpinner.tsx` (rendered when `isLoading === true`) |
| FR-6.3 Error state | `ErrorMessage.tsx` (rendered when TanStack Query `error` is set) |
| FR-7.1 Persistence | `database.py`, `todo.py` (SQLModel), Alembic migrations |
| FR-7.2 Durability | Docker Compose named volume on `db` service |

### Data Flow

```
User action
  → Component (local UI state)
    → TanStack Query mutation (optimistic update)
      → Axios → FastAPI router
        → todo_service
          → SQLModel → PostgreSQL
        ← SQLModel response
      ← FastAPI JSON response
    ← TanStack Query cache update
  ← React re-render
```

### Development Workflow

- `docker compose up` — starts all three services
- Frontend: `http://localhost:5173` (Vite HMR)
- Backend: `http://localhost:8000` (Uvicorn with reload)
- API docs: `http://localhost:8000/docs`
- DB: `localhost:5432` (accessible for direct inspection)

## Architecture Validation Results

### Coherence Validation ✅

**Decision Compatibility:** All technology choices are compatible. React 19 + dnd-kit + TanStack Query + Axios have no version conflicts. FastAPI + SQLModel + Alembic is the standard async Python stack. Docker Compose networking with CORS restricted to `http://localhost:5173` is correctly specified.

**Pattern Consistency:** `snake_case` naming throughout is consistent with FastAPI/Pydantic defaults. TanStack Query owns all server state — no parallel `useState` for remote data. Single Axios instance pattern enforced. Three-handler optimistic update pattern applied uniformly to all mutations.

**Structure Alignment:** Feature-based component folders with co-located tests align with the chosen patterns. Backend `routers/` → `services/` → `models/` layering enforces the service boundary. E2E tests isolated in `frontend/e2e/`.

### Requirements Coverage Validation ✅

**Functional Requirements:** All 13 FRs mapped to specific files and components (see Requirements to Structure Mapping). No FR is without an owning file.

**Non-Functional Requirements:**
- Performance: TanStack Query optimistic updates + Axios (NFR-1.1/1.2) ✅
- Maintainability: Feature-based structure, single-command startup (NFR-2.1/2.2) ✅
- Reliability: Docker named volume, TanStack Query error state surfacing (NFR-3.1/3.2) ✅
- Extensibility: Stateless API, UUID primary key ready for `user_id` FK (NFR-4.1/4.2) ✅
- Quality: Full test tooling specified, ≥ 80% coverage target (NFR-5.1/5.2/5.3) ✅

### Implementation Readiness Validation ✅

**Decision Completeness:** All critical decisions documented with technology versions. Starter commands specified. No ambiguous "TBD" entries remain.

**Structure Completeness:** Complete directory tree with every file named and annotated. All FR-to-file mappings explicit.

**Pattern Completeness:** All potential agent conflict points addressed — naming, structure, state ownership, error handling, test placement, optimistic update pattern.

### Gap Analysis Results

**Gaps resolved during validation:**
- **Styling approach:** Plain CSS — CSS files co-located with components (e.g. `TodoItem.css` alongside `TodoItem.tsx`). No framework dependency.
- **Primary key type:** UUID (`uuid4`) — auto-generated by SQLModel on insert. Frontend receives and stores as string.

**No remaining gaps.**

### Architecture Completeness Checklist

**Requirements Analysis**
- [x] Project context thoroughly analyzed
- [x] Scale and complexity assessed (Low — single-user local SPA)
- [x] Technical constraints identified (fixed stack, local only, single user)
- [x] Cross-cutting concerns mapped (optimistic updates, error handling, ordering, CORS, test coverage)

**Architectural Decisions**
- [x] Critical decisions documented with versions
- [x] Technology stack fully specified (React 19, FastAPI 0.136.x, PostgreSQL, Docker Compose)
- [x] Integration patterns defined (Axios → FastAPI → SQLModel → PostgreSQL)
- [x] Performance considerations addressed (optimistic updates, < 200ms API target)

**Implementation Patterns**
- [x] Naming conventions established (snake_case DB/API/Python, PascalCase components, camelCase hooks)
- [x] Structure patterns defined (co-located FE tests, separate BE tests, E2E in `e2e/`)
- [x] Communication patterns specified (TanStack Query three-handler optimistic pattern)
- [x] Process patterns documented (HTTPException backend, TanStack Query error state frontend)

**Project Structure**
- [x] Complete directory structure defined
- [x] Component boundaries established (router → service → model layering)
- [x] Integration points mapped (CORS, Axios base URL, Docker Compose networking)
- [x] Requirements to structure mapping complete (all 13 FRs mapped)

### Architecture Readiness Assessment

**Overall Status: READY FOR IMPLEMENTATION**

**Confidence Level:** High

**Key Strengths:**
- Every FR has an owning file — no implementation ambiguity
- Patterns eliminate the most common agent conflict points (state ownership, error handling, test placement)
- UUID primary key and stateless API make auth a clean future addition
- Single-command startup with full Docker Compose wiring

**Areas for Future Enhancement:**
- Add `/api/v1/` prefix when external consumers exist
- Add `user_id` FK via Alembic migration when auth is introduced
- Consider Tailwind if styling complexity grows

### Implementation Handoff

**AI Agent Guidelines:**
- Follow all architectural decisions exactly as documented
- Use the three-handler TanStack Query optimistic update pattern for all mutations
- Never expose SQLModel table models directly on API endpoints — always use schemas
- Co-locate CSS files with their component (`TodoItem.css` next to `TodoItem.tsx`)
- UUID primary keys are strings on the frontend — never cast to int

**First Implementation Priority:**
```bash
# 1. Scaffold the project
docker compose up (after writing docker-compose.yml)
npm create vite@latest frontend -- --template react-ts

# 2. Backend: Alembic init → create todos table migration → run
# 3. FastAPI: models → schemas → service → router
# 4. Frontend: Axios client → TanStack Query setup → components
# 5. Tests: pytest suite → Jest suite → Playwright E2E
```
