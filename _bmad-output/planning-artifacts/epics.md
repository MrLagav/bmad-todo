---
stepsCompleted: [1, 2, 3, 4]
status: complete
completedAt: '2026-05-29'
inputDocuments:
  - _bmad-output/planning-artifacts/prds/prd-TodoApp-2026-05-29/prd.md
  - _bmad-output/planning-artifacts/architecture.md
---

# TodoApp - Epic Breakdown

## Overview

This document provides the complete epic and story breakdown for TodoApp, decomposing the requirements from the PRD and Architecture into implementable stories.

## Requirements Inventory

### Functional Requirements

FR-1.1: A user can create a todo with a short text description.
FR-1.2: A user can view all todos in a list.
FR-1.3: A user can edit the text of an existing todo inline.
FR-1.4: A user can toggle a todo between complete and incomplete.
FR-1.5: A user can delete a single todo.
FR-2.1: Todos support drag-and-drop reordering.
FR-2.2: The user-defined order is persisted to the backend and restored on next load.
FR-3.1: A user can clear all completed todos in a single action.
FR-4.1: Completed todos are visually distinct from active todos (strikethrough, muted colour).
FR-5.1: The interface is usable on both desktop and mobile viewport sizes.
FR-6.1: An empty state is shown when no todos exist.
FR-6.2: A loading state is shown while data is being fetched from the API.
FR-6.3: An error state is shown when an API request fails, without crashing or raw error details.
FR-7.1: All todo data is stored in PostgreSQL via FastAPI backend.
FR-7.2: Data survives browser refresh and Docker container restarts (Docker volume).

### NonFunctional Requirements

NFR-1.1: UI interactions feel instantaneous via optimistic updates on the frontend.
NFR-1.2: API responses target < 200ms under normal local conditions.
NFR-2.1: Clear separation between frontend, backend, and data layers.
NFR-2.2: A new developer can run the app locally with one command and orient within 30 minutes.
NFR-3.1: Todo data durable across Docker container restarts via named volume.
NFR-3.2: Client-side and server-side errors handled gracefully without crashing.
NFR-4.1: Backend architecture must not prevent adding auth or multi-user support later.
NFR-4.2: API is stateless and user-agnostic at the data layer for v1.
NFR-5.1: Backend tested with pytest; linting/formatting with Ruff.
NFR-5.2: Frontend tested with Jest + React Testing Library; ESLint + Prettier.
NFR-5.3: ≥ 80% test coverage on core business logic (both layers).

### Additional Requirements

AR-1:  Project scaffold via `npm create vite@latest frontend -- --template react-ts`
AR-2:  Docker Compose — frontend (5173), backend (8000), db (5432) with named volume
AR-3:  FastAPI + SQLModel + Alembic; Python 3.11+
AR-4:  UUID primary keys; snake_case field naming throughout
AR-5:  TanStack Query for all server state; three-handler optimistic update pattern
AR-6:  dnd-kit for drag-and-drop; integer `order` field for position persistence
AR-7:  Single Axios instance in `src/api/client.ts`
AR-8:  Plain CSS co-located with components
AR-9:  CORS configured for http://localhost:5173 only
AR-10: Backend integration tests: pytest + HTTPX + Postman MCP; all 5 endpoints covered
AR-11: Minimum 10 Playwright E2E tests in `frontend/e2e/`; Chrome DevTools MCP for debugging
AR-12: E2E coverage: create, edit, complete, reorder, delete, bulk clear, empty state, loading state, error state, persist after refresh
AR-13: Zero WCAG 2.1 AA violations — verified with axe-core + Playwright
AR-14: Accessibility: semantic HTML, full keyboard navigation, ARIA labels on icon-only buttons, focus management on inline edit, sufficient colour contrast, screen reader announcements for dynamic changes
AR-15: Multi-stage Dockerfiles for frontend and backend — non-root users, health check instructions
AR-16: docker-compose.yml with proper networking, named volumes, environment variables, and compose profiles for dev/test environments
AR-17: Backend health check endpoint (GET /health) — containers report health status; logs accessible via `docker compose logs`
AR-18: Performance testing via Chrome DevTools MCP — analyze and document any issues found
AR-19: Security review via AI — scan for XSS, injection, and common vulnerabilities; document findings and remediations

### UX Design Requirements

None — no UX design document provided.

### FR Coverage Map

```
FR-1.1 Create todo          → Epic 2
FR-1.2 View todos           → Epic 2
FR-1.3 Inline edit          → Epic 2
FR-1.4 Toggle complete      → Epic 2
FR-1.5 Delete todo          → Epic 2
FR-2.1 Drag-and-drop        → Epic 3
FR-2.2 Persist order        → Epic 3
FR-3.1 Bulk clear           → Epic 3
FR-4.1 Visual status        → Epic 2
FR-5.1 Responsive UI        → Epic 2
FR-6.1 Empty state          → Epic 2
FR-6.2 Loading state        → Epic 2
FR-6.3 Error state          → Epic 2
FR-7.1 PostgreSQL storage   → Epic 1
FR-7.2 Data durability      → Epic 1
```

## Epic List

### Epic 1: Project Foundation & Infrastructure
Developers can run the complete stack locally with `docker compose up` — multi-stage Docker containers start, the backend health check passes, frontend loads, and data persists across restarts.
**FRs covered:** FR-7.1, FR-7.2
**ARs covered:** AR-1, AR-2, AR-3, AR-4, AR-9, AR-15, AR-16, AR-17

### Epic 2: Core Todo Management
Users can create, view, inline-edit, complete, and delete todos through a responsive, accessible interface with proper empty, loading, and error states. Unit and integration tests written as each component and endpoint is built.
**FRs covered:** FR-1.1, FR-1.2, FR-1.3, FR-1.4, FR-1.5, FR-4.1, FR-5.1, FR-6.1, FR-6.2, FR-6.3
**ARs covered:** AR-5, AR-7, AR-8, AR-10, AR-14
**NFRs addressed:** NFR-1.1, NFR-1.2, NFR-2.1, NFR-3.2, NFR-4.1, NFR-4.2, NFR-5.1, NFR-5.2

### Epic 3: Advanced Interactions
Users can reorder todos via drag-and-drop (order persisted across sessions) and bulk-clear all completed items in one action. Drag-and-drop is keyboard accessible.
**FRs covered:** FR-2.1, FR-2.2, FR-3.1
**ARs covered:** AR-6

## Epic 1: Project Foundation & Infrastructure

Developers can run the complete stack locally with `docker compose up` — multi-stage Docker containers start, the backend health check passes, frontend loads, and data persists across restarts.

### Story 1.1: Initialize Project Structure

As a developer,
I want the project directories, config files, and tooling scaffolded,
So that I have a clean, organized starting point that matches the architecture spec.

**Acceptance Criteria:**

**Given** an empty project directory
**When** I run the scaffold commands (`npm create vite@latest frontend -- --template react-ts` and manual backend setup)
**Then** the directory structure matches the architecture spec: `frontend/`, `backend/`, `docker-compose.yml`, `.env`, `.env.example`, `.gitignore`, `README.md`

**Given** the frontend directory
**When** I run `npm install`
**Then** all dependencies install without errors and `npm run dev` starts the Vite dev server

**Given** the backend directory
**When** I run `pip install -r requirements.txt`
**Then** all dependencies install without errors and `uvicorn app.main:app --reload` starts the FastAPI server

**Given** the frontend
**When** I run `npm run lint`
**Then** ESLint and Prettier are configured and pass with no errors

**Given** the backend
**When** I run `ruff check .`
**Then** Ruff is configured and passes with no violations

### Story 1.2: Containerize with Docker Compose

As a developer,
I want all services containerized and orchestrated with Docker Compose,
So that I can run the entire stack with a single `docker compose up` command.

**Acceptance Criteria:**

**Given** the project root
**When** I run `docker compose up`
**Then** frontend (port 5173), backend (port 8000), and db (port 5432) containers all start successfully

**Given** running containers
**When** I access `http://localhost:5173`
**Then** the React app loads in the browser

**Given** running containers
**When** I access `http://localhost:8000/docs`
**Then** the FastAPI OpenAPI docs load correctly

**Given** the Dockerfiles
**Then** both frontend and backend use multi-stage builds and run as non-root users

**Given** `docker compose down && docker compose up`
**Then** all services restart cleanly with no errors

**Given** `docker compose logs backend`
**Then** backend logs are readable and accessible

**Given** the docker-compose.yml
**Then** frontend and backend communicate via Docker's internal network (not localhost)

### Story 1.3: Database Setup & Schema Migration

As a developer,
I want the PostgreSQL database connected and the todos table created via an Alembic migration,
So that the backend can persist todo data across restarts.

**Acceptance Criteria:**

**Given** running containers
**When** the backend starts
**Then** it connects to PostgreSQL without errors (connection logged on startup)

**Given** the Alembic migration `001_create_todos_table`
**When** migrations run
**Then** the `todos` table is created with columns: `id` (UUID, PK), `text` (String), `completed` (Boolean, default false), `order` (Integer), `created_at` (DateTime, auto-set)

**Given** `docker compose up` from scratch
**Then** Alembic migrations run automatically before the API starts accepting requests

**Given** `docker compose down -v && docker compose up`
**Then** migrations run cleanly on a fresh database with no errors

**Given** the schema
**Then** it is designed to accommodate a future `user_id` FK column without a structural rewrite

### Story 1.4: Health Check & Environment Configuration

As a developer,
I want a backend health check endpoint and environment-driven configuration,
So that containers report health status and all configuration is managed via environment variables.

**Acceptance Criteria:**

**Given** running containers
**When** I call `GET /health`
**Then** the response is `200 OK` with body `{"status": "ok"}`

**Given** the Docker Compose health check configuration
**When** a container starts
**Then** Docker reports it as `healthy` (visible via `docker ps`)

**Given** the `.env.example` file
**Then** all required environment variables are documented with descriptions

**Given** the `.env` file
**Then** database URL, ports, and service URLs are configured via environment variables — no hardcoded values in code

**Given** compose profiles
**Then** a `test` profile exists that can start the stack with a separate test database

## Epic 2: Core Todo Management

Users can create, view, inline-edit, complete, and delete todos through a responsive, accessible interface with proper empty, loading, and error states. Unit and integration tests written as each component and endpoint is built.

### Story 2.1: Todo API — CRUD Endpoints

As a developer,
I want the FastAPI backend to expose all todo CRUD endpoints,
So that the frontend has a complete, tested API to work against.

**Acceptance Criteria:**

**Given** a running backend
**When** I call `POST /todos` with `{"text": "Buy milk"}`
**Then** it returns `201` with the created todo including `id`, `text`, `completed: false`, `order`, `created_at`

**Given** existing todos
**When** I call `GET /todos`
**Then** it returns `200` with an array of all todos ordered by `order` ascending

**Given** an existing todo
**When** I call `PATCH /todos/{id}` with `{"text": "Updated text"}`
**Then** it returns `200` with the updated todo

**Given** an existing todo
**When** I call `PATCH /todos/{id}` with `{"completed": true}`
**Then** it returns `200` with `completed: true`

**Given** an existing todo
**When** I call `DELETE /todos/{id}`
**Then** it returns `204` and the todo no longer appears in `GET /todos`

**Given** a non-existent todo id
**When** I call any endpoint with that id
**Then** it returns `404` with `{"detail": "Todo not found"}`

**Given** all 5 endpoints
**Then** integration tests written with pytest + HTTPX cover each endpoint including error cases
**And** Ruff passes with no violations on all backend files

### Story 2.2: Axios API Client & TanStack Query Setup

As a developer,
I want a configured Axios instance and TanStack Query wired into the React app,
So that all API calls follow the established patterns and server state is managed consistently.

**Acceptance Criteria:**

**Given** the frontend codebase
**Then** a single Axios instance exists at `src/api/client.ts` with `baseURL` from `VITE_API_URL`
**And** no other Axios instances are created anywhere in the codebase

**Given** the React app entry point (`main.tsx`)
**Then** `QueryClientProvider` wraps the app with a configured `QueryClient`

**Given** `src/api/todos.ts`
**Then** it exports typed functions for all 5 API operations using the shared Axios instance

**Given** `src/types/todo.ts`
**Then** it exports `Todo`, `CreateTodoPayload`, and `UpdateTodoPayload` TypeScript interfaces matching the API's snake_case fields

**Given** a network error from the API
**Then** Axios surfaces it as a structured error object (not a raw response)

### Story 2.3: View Todo List with Loading & Empty States

As a developer,
I want the TodoList component to fetch and display todos with loading and empty states,
So that users always know the status of their task list.

**Acceptance Criteria:**

**Given** the app loads
**When** the API request is in flight
**Then** the `LoadingSpinner` component is displayed

**Given** the API returns an empty array
**When** the list renders
**Then** the `EmptyState` component is displayed with a message indicating no todos exist

**Given** the API returns todos
**When** the list renders
**Then** each todo is displayed as a `TodoItem` in order

**Given** the API request fails
**When** the list renders
**Then** the `ErrorMessage` component is displayed without raw error details

**Given** the `TodoList`, `LoadingSpinner`, `EmptyState`, and `ErrorMessage` components
**Then** Jest + React Testing Library unit tests cover: loading state, empty state, list render, and error state
**And** each component has a co-located `.test.tsx` file

### Story 2.4: Create a Todo

As a user,
I want to type a task description and submit it to add a new todo,
So that I can capture tasks quickly without friction.

**Acceptance Criteria:**

**Given** the `AddTodo` input is visible
**When** I type a description and press Enter (or click the submit button)
**Then** the new todo appears in the list immediately (optimistic update)
**And** a `POST /todos` request is sent to the backend

**Given** the todo is submitted
**When** the API confirms success
**Then** the list reflects the server-persisted todo

**Given** the API call fails
**When** the optimistic update is rolled back
**Then** the todo is removed from the list and an error message is shown

**Given** an empty input
**When** I press Enter
**Then** no request is sent and the input remains focused

**Given** the `AddTodo` component
**Then** it has an accessible `<input>` with a label and a submit `<button>` with descriptive text
**And** unit tests cover: successful submit, empty submit guard, optimistic update rollback

### Story 2.5: Complete and Delete a Todo

As a user,
I want to mark a todo as complete and delete todos I no longer need,
So that I can manage the state of my task list.

**Acceptance Criteria:**

**Given** an active todo
**When** I click the complete toggle
**Then** the todo is visually marked as complete (strikethrough, muted colour) immediately (optimistic)
**And** a `PATCH /todos/{id}` request with `{"completed": true}` is sent

**Given** a completed todo
**When** I click the complete toggle again
**Then** it reverts to active state immediately (optimistic)
**And** a `PATCH /todos/{id}` request with `{"completed": false}` is sent

**Given** a todo
**When** I click the delete button
**Then** the todo is removed from the list immediately (optimistic)
**And** a `DELETE /todos/{id}` request is sent

**Given** either action fails at the API
**Then** the optimistic change is rolled back and an error message is shown

**Given** the complete toggle and delete button
**Then** both have ARIA labels (e.g. `aria-label="Mark complete"`, `aria-label="Delete todo"`)
**And** both are keyboard-accessible (focusable and activatable via Enter/Space)
**And** unit tests cover: toggle complete, toggle incomplete, delete, rollback on error

### Story 2.6: Inline Edit a Todo

As a user,
I want to edit the text of an existing todo in place,
So that I can correct or update tasks without deleting and recreating them.

**Acceptance Criteria:**

**Given** a todo in the list
**When** I double-click or click an edit button on it
**Then** the text is replaced with an editable input pre-filled with the current text
**And** focus moves to the input automatically

**Given** the edit input is active
**When** I press Enter or blur the input
**Then** a `PATCH /todos/{id}` request is sent with the new text
**And** the todo reverts to display mode showing the updated text

**Given** the edit input is active
**When** I press Escape
**Then** the edit is cancelled, the original text is restored, and focus returns to the todo item

**Given** I clear the input and press Enter
**Then** no request is sent and the original text is restored

**Given** the edit input
**Then** it has an accessible label and is announced to screen readers when it opens
**And** unit tests cover: open edit, save on Enter, save on blur, cancel on Escape, empty text guard

### Story 2.7: Responsive UI & Accessibility Baseline

As a user,
I want the app to work on both desktop and mobile and be fully keyboard-navigable,
So that I can use it regardless of my device or input method.

**Acceptance Criteria:**

**Given** the app at 375px viewport width (mobile)
**Then** all todo interactions (add, complete, delete, edit) are usable without horizontal scrolling

**Given** the app at 1280px viewport width (desktop)
**Then** the layout is well-proportioned and all interactions are usable

**Given** the app
**When** I navigate using only the keyboard (Tab, Enter, Escape, Space)
**Then** I can reach and activate every interactive element without using a mouse

**Given** all completed todo items
**Then** the visual distinction (strikethrough, muted colour) meets WCAG AA contrast requirements

**Given** all interactive elements
**Then** focus indicators are visible and meet WCAG AA contrast

**Given** dynamic changes (todo added, completed, deleted)
**Then** they are announced to screen readers via appropriate ARIA live regions or role attributes

**Given** the full component suite
**Then** an axe-core accessibility audit run via jest-axe returns zero violations per component

## Epic 3: Advanced Interactions

Users can reorder todos via drag-and-drop (order persisted across sessions) and bulk-clear all completed items in one action. Drag-and-drop is keyboard accessible.

### Story 3.1: Persist Todo Order via Backend

As a developer,
I want the backend to support updating a todo's position,
So that the frontend can persist drag-and-drop order changes across sessions.

**Acceptance Criteria:**

**Given** an existing todo
**When** I call `PATCH /todos/{id}` with `{"order": 2}`
**Then** it returns `200` with the updated todo reflecting the new order value

**Given** `GET /todos`
**Then** todos are always returned sorted by `order` ascending

**Given** two todos with orders swapped via PATCH
**When** I call `GET /todos`
**Then** they appear in the updated order

**Given** the reorder endpoint
**Then** integration tests cover: valid reorder, invalid id, order persistence after restart
**And** Ruff passes with no violations

### Story 3.2: Drag-and-Drop Reordering

As a user,
I want to drag todos into a new position in the list,
So that I can organise my tasks in the order that matters to me.

**Acceptance Criteria:**

**Given** a list of todos
**When** I drag a todo to a new position and release it
**Then** the todo moves to that position immediately in the UI (optimistic)
**And** a `PATCH /todos/{id}` request is sent with the new `order` value

**Given** the drag completes successfully
**When** I refresh the page
**Then** the todos appear in the same order as after the drag

**Given** the PATCH request fails
**Then** the todo list reverts to its pre-drag order and an error message is shown

**Given** a todo's drag handle
**Then** it has `aria-label="Drag to reorder"` and the drag handle role is communicated to screen readers

**Given** the dnd-kit setup
**Then** keyboard reordering is supported (Space to lift, arrow keys to move, Space/Enter to drop, Escape to cancel)

**Given** the drag-and-drop implementation
**Then** unit tests cover: drag end triggers PATCH, optimistic update applies, rollback on error

### Story 3.3: Bulk Clear Completed Todos

As a user,
I want to clear all completed todos in one action,
So that I can clean up my list without deleting items one by one.

**Acceptance Criteria:**

**Given** one or more completed todos exist
**When** I click the "Clear completed" button
**Then** all completed todos are removed from the list immediately (optimistic)
**And** a `DELETE /todos?completed=true` request is sent

**Given** no completed todos exist
**Then** the "Clear completed" button is disabled or hidden

**Given** the DELETE request fails
**Then** the completed todos are restored to the list and an error message is shown

**Given** the "Clear completed" button
**Then** it is keyboard-accessible and has a descriptive accessible label

**Given** the backend `DELETE /todos?completed=true` endpoint
**Then** integration tests cover: bulk delete with completed todos, no-op when none completed
**And** a unit test covers: button disabled/hidden when no completed todos, optimistic removal, rollback on error

### Epic 4: Quality Assurance & Audit
The application passes a full QA sweep: 10+ Playwright E2E tests, ≥ 80% test coverage on both layers, zero WCAG 2.1 AA violations, performance baseline documented, and security review completed with findings documented.
**NFRs addressed:** NFR-5.1, NFR-5.2, NFR-5.3
**ARs covered:** AR-11, AR-12, AR-13, AR-18, AR-19
**QA tasks:** Test coverage analysis, performance audit (Chrome DevTools MCP), accessibility audit (axe-core + Lighthouse via Playwright), security review (XSS, injection, common vulnerabilities)

## Epic 4: Quality Assurance & Audit

The application passes a full QA sweep — 10+ Playwright E2E tests, ≥ 80% test coverage on both layers, zero WCAG 2.1 AA violations, performance baseline documented, and security review completed.

### Story 4.1: Playwright E2E Test Suite

As a developer,
I want a comprehensive Playwright E2E test suite covering all core user journeys,
So that regressions in critical flows are caught automatically.

**Acceptance Criteria:**

**Given** the Playwright configuration in `frontend/e2e/playwright.config.ts`
**Then** it targets `http://localhost:5173` and is runnable via `npm run test:e2e`

**Given** the E2E suite
**Then** it contains a minimum of 10 tests covering:
- Create a todo
- Edit a todo inline
- Complete a todo (toggle active → complete)
- Reorder todos via drag-and-drop
- Delete a single todo
- Bulk clear completed todos
- Empty state displays when no todos exist
- Loading state displays on initial fetch
- Error state displays when the API is unreachable
- Data persists after page refresh (todo survives `window.location.reload()`)

**Given** Playwright MCP is available
**Then** it is used to automate browser interactions in the test suite

**Given** all 10+ tests
**When** I run `npm run test:e2e` against a running stack
**Then** all tests pass with no flaky failures

### Story 4.2: Test Coverage Analysis & Gap Remediation

As a developer,
I want to measure test coverage on both layers and close any significant gaps,
So that the codebase meets the ≥ 80% coverage target on core business logic.

**Acceptance Criteria:**

**Given** the backend
**When** I run `pytest --cov=app --cov-report=term-missing`
**Then** coverage on `app/services/` and `app/routers/` is ≥ 80%
**And** a coverage report is generated and reviewed for gaps

**Given** the frontend
**When** I run `npm run test:coverage`
**Then** coverage on `src/hooks/` and `src/components/` is ≥ 80%
**And** a coverage report is generated and reviewed for gaps

**Given** any file below 80% coverage
**Then** additional tests are written to close the gap before this story is marked done

**Given** the final coverage reports
**Then** they are saved to `_bmad-output/implementation-artifacts/coverage-report.md` documenting per-layer results

### Story 4.3: Accessibility Audit — Zero WCAG AA Violations

As a developer,
I want a full accessibility audit confirming zero WCAG 2.1 AA violations,
So that the application is usable by people with disabilities and meets the stated standard.

**Acceptance Criteria:**

**Given** axe-core integrated with Playwright
**When** I run the accessibility audit against the live app
**Then** zero WCAG 2.1 AA violations are reported on: the main todo list view, the add todo interaction, the inline edit interaction, the empty state, and the error state

**Given** Lighthouse via Playwright (or Chrome DevTools MCP)
**When** I run an accessibility audit
**Then** the accessibility score is 100 (or all failures are documented as false positives with justification)

**Given** keyboard-only navigation
**When** I tab through every interactive element
**Then** all elements are reachable and operable without a mouse (manually verified and documented)

**Given** the audit results
**Then** findings are saved to `_bmad-output/implementation-artifacts/accessibility-audit.md`
**And** any violations found are fixed before this story is marked done

### Story 4.4: Performance Baseline

As a developer,
I want to measure and document application performance under normal local conditions,
So that regressions can be detected and the app meets the < 200ms API response target.

**Acceptance Criteria:**

**Given** Chrome DevTools MCP connected to the running app
**When** I perform each core interaction (load list, create, complete, delete, reorder)
**Then** API response times are measured and recorded

**Given** the API response measurements
**Then** all endpoints respond in < 200ms under normal local conditions (per NFR-1.2)

**Given** the frontend
**When** I load the app with 20+ todos
**Then** the initial render completes within an acceptable time (no jank or blocking)

**Given** the performance findings
**Then** they are documented in `_bmad-output/implementation-artifacts/performance-report.md` including any issues found and their resolutions

### Story 4.5: Security Review

As a developer,
I want an AI-assisted security review of the codebase,
So that common vulnerabilities are identified and remediated before the project is considered complete.

**Acceptance Criteria:**

**Given** the backend codebase
**When** reviewed for security issues
**Then** the following are checked and confirmed safe or remediated: SQL injection (via SQLModel parameterised queries), input validation (Pydantic schema enforcement on all endpoints), error message leakage (no stack traces in API responses), CORS misconfiguration (only `localhost:5173` allowed)

**Given** the frontend codebase
**When** reviewed for security issues
**Then** the following are checked and confirmed safe or remediated: XSS via dangerouslySetInnerHTML (must not be used), environment variable exposure (no secrets in `VITE_` prefixed vars), dependency vulnerabilities (`npm audit` passes with no high/critical issues)

**Given** the security review
**Then** findings (including "no issues found" confirmations per category) are documented in `_bmad-output/implementation-artifacts/security-review.md`
**And** any high or critical findings are remediated before this story is marked done
