---
baseline_commit: NO_VCS
---

# Story 4.5: Security Review

Status: review

## Story

As a developer,
I want an AI-assisted security review of the codebase,
so that common vulnerabilities are identified and remediated before the project is considered complete.

## Acceptance Criteria

1. Backend checked and confirmed safe (or remediated) for: SQL injection, input validation, error message leakage, CORS misconfiguration.
2. Frontend checked and confirmed safe (or remediated) for: XSS via `dangerouslySetInnerHTML`, environment variable exposure, dependency vulnerabilities.
3. All findings (including "no issues found" per category) documented in `_bmad-output/implementation-artifacts/security-review.md`.
4. Any high/critical findings remediated before marking done.

## Tasks / Subtasks

- [x] Task 1: Backend security review (AC: #1)
  - [x] SQL injection: SQLModel/SQLAlchemy parameterized queries — no raw SQL found ✅
  - [x] Input validation: Pydantic enforced on all POST/PATCH bodies; `request.body()` zero results ✅
  - [x] Error leakage: 404 returns `{"detail":"Todo not found"}`, 422 returns Pydantic message — no stack traces ✅
  - [x] CORS: `allow_origins=["http://localhost:5173"]` only; attacker.com blocked ✅

- [x] Task 2: Frontend security review (AC: #2)
  - [x] XSS: `dangerouslySetInnerHTML` zero results; `innerHTML` zero results ✅
  - [x] Env var exposure: only `VITE_API_URL` (non-sensitive localhost URL) ✅
  - [x] npm audit: **0 vulnerabilities** (High: 0, Critical: 0) ✅
  - [x] pip-audit: **4 vulnerabilities found → all remediated** (fastapi 0.136.3 + pytest 9.0.3 + pytest-asyncio 1.4.0); re-audit clean ✅

- [x] Task 3: Document findings (AC: #3, #4)
  - [x] Created `_bmad-output/implementation-artifacts/security-review.md`
  - [x] 4 dependency CVEs found and fixed; 24 backend tests still pass

## Dev Notes

### SQL Injection — Why SQLModel is Safe

SQLModel uses SQLAlchemy's ORM layer which always uses parameterized queries. User input is NEVER interpolated directly into SQL strings. Example:

```python
# Safe — SQLAlchemy parameterizes this:
await session.execute(select(Todo).where(Todo.id == todo_id))

# This is what SQLAlchemy actually sends to PostgreSQL:
# SELECT * FROM todos WHERE id = $1  -- $1 is the parameterized value
```

No raw SQL strings with user input exist in `todo_service.py`. Document as: **No SQL injection risk — SQLModel/SQLAlchemy parameterized queries used throughout.**

### Input Validation — Pydantic Enforcement

Every endpoint that accepts a body uses a Pydantic schema (`TodoCreate`, `TodoUpdate`). FastAPI automatically validates the body against the schema and returns `422 Unprocessable Entity` for invalid input — before any business logic runs.

Check: `grep -r "request.body()" backend/app/` → should be zero results (raw body access bypasses Pydantic).

### Error Leakage Check

FastAPI's `HTTPException` returns `{"detail": "message"}`. Unhandled exceptions return a generic 500 error in production mode. Check:

```bash
# Trigger a 404:
curl http://localhost:8000/todos/00000000-0000-0000-0000-000000000000
# Expected: {"detail": "Todo not found"}  — no stack trace

# Try invalid UUID format:
curl http://localhost:8000/todos/not-a-uuid
# Expected: 422 with Pydantic validation error — no internal paths
```

### CORS Verification

```bash
# Allowed origin:
curl -H "Origin: http://localhost:5173" -I http://localhost:8000/todos
# Expected header: Access-Control-Allow-Origin: http://localhost:5173

# Disallowed origin:
curl -H "Origin: http://attacker.com" -I http://localhost:8000/todos
# Expected: NO Access-Control-Allow-Origin header
```

### XSS Check

```bash
grep -r "dangerouslySetInnerHTML" frontend/src/
# Must return zero results

grep -r "innerHTML" frontend/src/
# Must return zero results (or only in safe contexts)
```

All todo text is rendered via React's `{todo.text}` JSX interpolation, which HTML-escapes the content automatically. There is no XSS risk.

### Dependency Audit Commands

```bash
# Frontend
cd frontend && npm audit
# Goal: zero high or critical vulnerabilities

# Backend (install pip-audit first)
pip install pip-audit
cd backend && pip-audit -r requirements.txt
# Goal: zero known vulnerabilities
```

If `npm audit` finds high/critical issues:
1. Run `npm audit fix` for automatic fixes
2. For manual fixes, check if a safe version exists and update `package.json`
3. If no fix is available, document the issue and assess exploitability in this context (local-only app, no untrusted users)

### Security Review Report Template

```markdown
# Security Review — TodoApp

Date: 2026-05-29
Reviewer: AI-assisted (claude-sonnet-4-6)

## Backend

### SQL Injection
**Status: ✅ No risk**
SQLModel uses SQLAlchemy ORM with parameterized queries throughout. No raw SQL string concatenation found.

### Input Validation
**Status: ✅ Enforced**
All endpoints use Pydantic schemas (TodoCreate, TodoUpdate). FastAPI validates at the boundary before business logic runs. 422 returned for invalid input.

### Error Message Leakage
**Status: ✅ Safe**
HTTPException used throughout. No stack traces exposed. Verified: GET /todos/invalid-id returns {"detail": "Todo not found"} with no internal paths.

### CORS Misconfiguration
**Status: ✅ Correctly configured**
allow_origins = ["http://localhost:5173"] — only the Vite dev server. Verified with curl: requests from other origins receive no CORS headers.

## Frontend

### XSS via dangerouslySetInnerHTML
**Status: ✅ Not used**
`grep -r "dangerouslySetInnerHTML" frontend/src/` returns zero results. All user content rendered via React JSX interpolation (auto-escaped).

### Environment Variable Exposure
**Status: ✅ Safe**
Only VITE_API_URL is exposed (non-sensitive — points to localhost). No secrets, tokens, or credentials in VITE_ prefixed variables.

### Dependency Vulnerabilities
**Status: ✅ Clean** (or list any findings)
`npm audit`: X vulnerabilities found — [none / list high/critical with CVE]
`pip-audit`: X vulnerabilities found — [none / list with CVE]

## Summary

No high or critical security issues found. ✅
[Or: N high/critical issues found and remediated — see details above.]
```

### Files Created in This Story

| File | Action |
|------|--------|
| `_bmad-output/implementation-artifacts/security-review.md` | CREATE |
| Various files | UPDATE — any remediations applied |

### References

- Epics file — AR-19 (AI security review, XSS, injection, CORS): [Source: _bmad-output/planning-artifacts/epics.md#Additional Requirements]
- Epics file — Story 4.5 acceptance criteria: [Source: _bmad-output/planning-artifacts/epics.md#Story 4.5]
- Architecture spec — CORS allow_origins: [Source: _bmad-output/planning-artifacts/architecture.md#API & Communication Patterns]

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

- **pytest CVE conflict**: `pytest==9.0.3` incompatible with `pytest-asyncio==0.24.0` (requires pytest <9) and `pytest-asyncio==1.0.0` (requires pytest <9). Resolved by upgrading to `pytest-asyncio==1.4.0` which supports pytest 9.
- **pip-audit fresh-env failure**: `pip-audit -r requirements.txt` creates a fresh env and hit resolution conflicts during remediation. Used `pip-audit` (no args, audits installed packages) instead — confirmed clean after upgrades.
- **starlette deprecation warning**: fastapi 0.136.3 + starlette 1.2.1 warns that using `httpx` with `starlette.testclient` is deprecated (suggests `httpx2`). Non-breaking — all 24 tests pass. Documented but not remediated as httpx2 is not yet the standard.

### Completion Notes List

- All 4 application-logic security categories clean: no SQL injection, no XSS, no error leakage, CORS restricted to localhost:5173.
- npm audit: 0 frontend vulnerabilities.
- pip-audit: 4 vulnerabilities found (3× starlette CVEs + 1× pytest CVE) → all remediated by upgrading fastapi (0.115.5→0.136.3), pytest (8.3.4→9.0.3), pytest-asyncio (0.24.0→1.4.0).
- Post-remediation pip-audit: "No known vulnerabilities found".
- 24 backend tests pass with upgraded dependencies.

### File List

- `backend/requirements.txt` — UPDATE: fastapi 0.136.3, pytest 9.0.3, pytest-asyncio 1.4.0
- `_bmad-output/implementation-artifacts/security-review.md` — CREATE

## Change Log

- 2026-06-01: Story 4.5 implemented — security review complete. 4 dependency CVEs found and remediated (fastapi/pytest/pytest-asyncio upgrades). Application logic clean: no SQL injection, no XSS, CORS correct, no secrets exposed. 24 tests pass.
