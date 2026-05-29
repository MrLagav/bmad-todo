# TodoApp

A full-stack todo application built with React + FastAPI + PostgreSQL.

## Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, TanStack Query |
| Backend | FastAPI, SQLModel, SQLAlchemy (async), Alembic |
| Database | PostgreSQL 16 |
| Infrastructure | Docker Compose |

## Quickstart

```bash
cp .env.example .env
docker compose up
```

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8000 |
| API Docs (Swagger) | http://localhost:8000/docs |

All three containers (`frontend`, `backend`, `db`) report healthy on startup. Alembic migrations run automatically before the API accepts requests.

## Environment Variables

Copy `.env.example` to `.env` before running. All configuration is environment-driven — no hardcoded values in code.

```bash
cp .env.example .env
```

See `.env.example` for the full list of variables with descriptions.

## Local Development (without Docker)

### Backend

Requires Python 3.11+ and a running PostgreSQL instance.

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
export DATABASE_URL=postgresql+asyncpg://todoapp:todoapp@localhost:5432/todoapp
uvicorn app.main:app --reload
```

Migrations run automatically on startup via the FastAPI lifespan hook.

### Frontend

Requires Node 20+.

```bash
cd frontend
npm install
npm run dev
```

Set `VITE_API_URL` in `.env` to point to the backend (default: `http://localhost:8000`).

## Testing

### Backend unit tests

```bash
cd backend
source .venv/bin/activate
pytest
```

### Integration tests (test database)

Start the isolated test database first:

```bash
docker compose --profile test up db-test -d
```

Then run tests with the test DB URL:

```bash
cd backend
TEST_DATABASE_URL=postgresql+asyncpg://todoapp_test:todoapp_test@localhost:5433/todoapp_test pytest
```

The test database runs on port `5433` and is completely independent of the dev database on `5432`.

## Project Structure

```
.
├── backend/
│   ├── app/
│   │   ├── core/        # config, database session
│   │   ├── models/      # SQLModel table classes
│   │   ├── routers/     # FastAPI route handlers
│   │   ├── schemas/     # Pydantic request/response schemas
│   │   ├── services/    # business logic
│   │   └── main.py      # FastAPI app, CORS, lifespan
│   ├── alembic/         # database migrations
│   └── tests/
├── frontend/
│   └── src/
├── docker-compose.yml
└── .env.example
```

## Useful Commands

```bash
# View logs
docker compose logs -f backend

# Reset database (destroy volume, re-run migrations)
docker compose down -v && docker compose up

# Run Alembic migrations manually (inside backend container)
docker exec -it bmad_todoapp-backend-1 alembic upgrade head

# Check migration history
docker exec -it bmad_todoapp-backend-1 alembic history

# Inspect the todos table
docker exec -it bmad_todoapp-db-1 psql -U todoapp -d todoapp -c "\d todos"
```
