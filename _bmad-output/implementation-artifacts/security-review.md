# Security Review — TodoApp

Date: 2026-06-01
Reviewer: AI-assisted (claude-opus-4-8)
Scope: Full codebase — backend (FastAPI/SQLModel) + frontend (React/TypeScript)

---

## Backend

### SQL Injection
**Status: ✅ No risk**

SQLModel uses SQLAlchemy ORM with parameterized queries throughout. No raw SQL string concatenation found in `todo_service.py`.

Verification:
- `grep -rn "execute.*f\""` → zero results
- `grep -rn "text("` in services/ → zero results

All queries use SQLAlchemy constructs (`select(Todo).order_by(...)`, `session.get(Todo, id)`, etc.) which compile to parameterized `$1` placeholders in PostgreSQL. User input is never interpolated into SQL strings.

### Input Validation
**Status: ✅ Enforced**

All endpoints that accept a body use Pydantic schemas:
- `POST /todos` → `TodoCreate` (text: str, min_length=1, max_length=500)
- `PATCH /todos/{id}` → `TodoUpdate` (all fields optional)
- `DELETE /todos?completed=true` → query param validated as bool

FastAPI validates at the boundary before any business logic runs. Invalid input returns `422 Unprocessable Entity` automatically. No `request.body()` raw access found.

### Error Message Leakage
**Status: ✅ Safe**

`HTTPException` used throughout — returns `{"detail": "message"}` with no stack traces or internal paths.

Verified:
- `PATCH /todos/00000000-0000-0000-0000-000000000000` → `{"detail": "Todo not found"}`
- `PATCH /todos/not-a-uuid` → `{"detail": [{"type": "uuid_parsing", "msg": "Input should be a valid UUID..."}]}` — Pydantic validation error, no internal paths

### CORS Configuration
**Status: ✅ Correctly configured**

```python
allow_origins=["http://localhost:5173"]  # Vite dev server only
allow_credentials=False
```

Verified with curl:
- `Origin: http://localhost:5173` → `Access-Control-Allow-Origin: http://localhost:5173` ✅
- `Origin: http://attacker.com` → No CORS headers returned ✅

---

## Frontend

### XSS via dangerouslySetInnerHTML
**Status: ✅ Not used**

```
grep -r "dangerouslySetInnerHTML" frontend/src/ → zero results
grep -r "innerHTML" frontend/src/ → zero results
```

All user content (`todo.text`) is rendered via React's JSX interpolation (`{todo.text}`), which HTML-escapes content automatically. No XSS vectors exist.

### Environment Variable Exposure
**Status: ✅ Safe**

Only `VITE_API_URL` is exposed to the client bundle (points to `http://localhost:8000`). This is a non-sensitive, public endpoint address — not a secret, token, or credential.

No sensitive values (API keys, database credentials, etc.) appear in any `VITE_` prefixed variable.

### Dependency Vulnerabilities
**Status: ✅ Clean (after remediation)**

**Frontend — npm audit:**
```
Total: 0 vulnerabilities (High: 0, Critical: 0)
```

**Backend — pip-audit (initial scan):**
Found 4 vulnerabilities:
| Package | Version | CVE | Fix |
|---------|---------|-----|-----|
| `starlette` | 0.41.3 | CVE-2025-54121 | ≥ 0.47.2 |
| `starlette` | 0.41.3 | CVE-2025-62727 | ≥ 0.49.1 |
| `starlette` | 0.41.3 | PYSEC-2026-161 | ≥ 1.0.1 |
| `pytest` | 8.3.4 | CVE-2025-71176 | ≥ 9.0.3 |

**Remediation applied:**
- `fastapi` upgraded from `0.115.5` → `0.136.3` (pulls `starlette 1.2.1`, fixing all 3 CVEs)
- `pytest` upgraded from `8.3.4` → `9.0.3`
- `pytest-asyncio` upgraded from `0.24.0` → `1.4.0` (required for pytest 9 compat)
- All 24 backend tests pass after upgrade ✅

**Backend — pip-audit (post-remediation):**
```
No known vulnerabilities found
```

---

## Summary

No high or critical security issues found in the application logic. Four dependency vulnerabilities were identified and fully remediated by upgrading `fastapi`, `pytest`, and `pytest-asyncio`.

| Category | Status |
|----------|--------|
| SQL injection | ✅ No risk (parameterized ORM) |
| Input validation | ✅ Pydantic enforced at boundary |
| Error message leakage | ✅ No stack traces exposed |
| CORS misconfiguration | ✅ Restricted to localhost:5173 |
| XSS | ✅ Not used; React auto-escapes |
| Env var exposure | ✅ Only non-sensitive VITE_API_URL |
| Frontend deps | ✅ 0 vulnerabilities |
| Backend deps | ✅ 0 vulnerabilities (after upgrade) |
