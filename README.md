# TodoApp

A full-stack todo application built with React + FastAPI + PostgreSQL.

## Stack

- **Frontend:** React 19, TypeScript, Vite, TanStack Query
- **Backend:** FastAPI, SQLModel, PostgreSQL, Alembic
- **Infrastructure:** Docker Compose

## Quickstart

```bash
docker compose up
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

## Local Development (without Docker)

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```
