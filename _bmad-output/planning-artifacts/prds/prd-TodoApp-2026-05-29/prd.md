---
title: TodoApp PRD
status: final
created: 2026-05-29
updated: 2026-05-29
---

# TodoApp — Product Requirements Document

## 1. Vision & Problem Statement

**TodoApp** is a minimal full-stack task management application for a single user who finds existing tools bloated and over-engineered. It provides a fast, no-nonsense interface for managing personal tasks — locally hosted, database-backed, and built with a clean, developer-friendly stack (React + FastAPI + PostgreSQL + Docker Compose) that is easy to understand, run, and extend.

Existing todo tools either carry too much weight (accounts, collaboration, notifications, integrations) or are too ephemeral (browser storage that disappears on refresh). TodoApp occupies the middle ground: a locally-run, database-persisted application that works immediately with no login friction and no unnecessary surface area.

## 2. Target User

**Primary user:** A developer running the app locally who wants to manage personal tasks without signing up for anything or configuring a cloud service. Comfortable with Docker; expects the application to work after a single `docker compose up` command.

## 3. Core Features & Functional Requirements

### F1 — Todo Management (CRUD)

- **FR-1.1** A user can create a todo with a short text description.
- **FR-1.2** A user can view all todos in a list.
- **FR-1.3** A user can edit the text of an existing todo inline.
- **FR-1.4** A user can toggle a todo between complete and incomplete.
- **FR-1.5** A user can delete a single todo.

### F2 — Ordering

- **FR-2.1** Todos support drag-and-drop reordering.
- **FR-2.2** The user-defined order is persisted to the backend and restored on next load.

### F3 — Bulk Actions

- **FR-3.1** A user can clear all completed todos in a single action.

### F4 — Visual Status Differentiation

- **FR-4.1** Completed todos are visually distinct from active todos (e.g. strikethrough text, muted colour) to communicate status at a glance.

### F5 — Responsive UI

- **FR-5.1** The interface is usable on both desktop and mobile viewport sizes.

### F6 — UI States

- **FR-6.1** An empty state is shown when no todos exist.
- **FR-6.2** A loading state is shown while data is being fetched from the API.
- **FR-6.3** An error state is shown when an API request fails, without crashing or displaying raw error details.

### F7 — Data Persistence

- **FR-7.1** All todo data is stored in PostgreSQL via the FastAPI backend.
- **FR-7.2** Data survives browser refresh and Docker container restarts (via Docker volume).

## 4. API Design

The backend exposes a small, well-defined REST API. All routes operate on a single user's data (no auth context in v1).

| Method   | Endpoint                | Purpose                         |
|----------|-------------------------|---------------------------------|
| `GET`    | `/todos`                | Fetch all todos                 |
| `POST`   | `/todos`                | Create a todo                   |
| `PATCH`  | `/todos/{id}`           | Update text, status, or order   |
| `DELETE` | `/todos/{id}`           | Delete a single todo            |
| `DELETE` | `/todos?completed=true` | Bulk delete all completed todos |

API responses use standard HTTP status codes. Errors return a structured JSON body with a human-readable message.

## 5. Non-Functional Requirements

### Performance

- **NFR-1.1** UI interactions (add, edit, complete, reorder, delete) feel instantaneous; optimistic updates are applied on the frontend where practical.
- **NFR-1.2** API responses target < 200ms under normal local conditions.

### Maintainability

- **NFR-2.1** Clear separation between frontend, backend, and data layers.
- **NFR-2.2** A developer unfamiliar with the codebase can run the application locally with a single command and orient themselves within 30 minutes.

### Reliability

- **NFR-3.1** Todo data is durable across container restarts via a Docker-managed volume.
- **NFR-3.2** Client-side and server-side errors are handled gracefully; failures are surfaced to the user without crashing the application.

### Extensibility

- **NFR-4.1** The backend architecture does not prevent adding authentication or multi-user support in a future iteration.
- **NFR-4.2** The API is stateless and user-agnostic at the data layer for v1.

### Quality

- **NFR-5.1** Backend: unit and integration tests written with pytest; linting and formatting enforced with Ruff.
- **NFR-5.2** Frontend: unit tests written with Jest and React Testing Library; linting with ESLint and formatting with Prettier.
- **NFR-5.3** Backend and frontend both achieve ≥ 80% test coverage on core business logic.

## 6. Tech Stack

| Layer     | Technology       |
|-----------|------------------|
| Frontend  | React            |
| Backend   | FastAPI (Python) |
| Database  | PostgreSQL       |
| Dev infra | Docker Compose   |

## 7. Success Metrics

1. A user can complete all core actions — create, edit, complete, reorder, delete, bulk clear — without guidance or onboarding.
2. Data persists correctly across browser refreshes and `docker compose down` / `docker compose up` cycles.
3. The application handles empty, loading, and error states without breaking or exposing raw errors to the user.
4. All API endpoints have test coverage; frontend components have unit tests for core interactions.
5. A developer unfamiliar with the codebase can run it locally with a single command and understand the structure within 30 minutes.
6. Backend and frontend test coverage meets ≥ 80% on core business logic.

Counter-metric: success is **not** measured by feature count. Adding scope beyond what is defined here is a signal the product has drifted from its intent.

## 8. Out of Scope (v1)

Explicitly excluded from the initial delivery:

- User accounts and authentication
- Multi-user support and collaboration
- Task prioritization or labels
- Deadlines and due dates
- Notifications and reminders
- Cloud deployment and hosting
