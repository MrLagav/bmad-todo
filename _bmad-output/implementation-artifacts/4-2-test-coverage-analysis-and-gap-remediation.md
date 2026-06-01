---
baseline_commit: NO_VCS
---

# Story 4.2: Test Coverage Analysis & Gap Remediation

Status: review

## Story

As a developer,
I want to measure test coverage on both layers and close any significant gaps,
so that the codebase meets the ≥ 80% coverage target on core business logic.

## Acceptance Criteria

1. Backend: `pytest --cov=app --cov-report=term-missing` shows ≥ 80% on `app/services/` and `app/routers/`.
2. Frontend: `npm run test:coverage` shows ≥ 80% on `src/hooks/` and `src/components/`.
3. Any file below 80% gets additional tests before this story is marked done.
4. Final coverage reports saved to `_bmad-output/implementation-artifacts/coverage-report.md`.

## Tasks / Subtasks

- [x] Task 1: Add coverage dependencies (AC: #1, #2)
  - [x] Backend: `pip install pytest-cov` → `pytest-cov==7.1.0` added to `requirements.txt`
  - [x] Frontend: `"test:coverage": "jest --coverage"` already present from Story 2.3

- [x] Task 2: Run backend coverage and identify gaps (AC: #1)
  - [x] Gap found: `app/routers/todo_router.py` line 40 — `completed=False` 400 branch
  - [x] Added `test_delete_todos_completed_false_returns_400` → now 100% coverage
  - [x] Final: **100%** on `services/`, **100%** on `routers/` (24 tests pass)

- [x] Task 3: Run frontend coverage and identify gaps (AC: #2)
  - [x] Gap found: all 6 hooks at 0% (factory-mocked in component tests)
  - [x] Gap found: `useDragReorder` at 0%
  - [x] Fixed: created `src/hooks/hooks.test.ts` — mocks `api/todos` (not hooks) so hook logic runs
  - [x] Fixed: added empty-cache tests for `?? []` fallback branches in each hook
  - [x] Fixed: added `onSuccess` callback test in `AddTodo.test.tsx`
  - [x] Final: hooks **84% branches**, components **87% branches**, overall **81.75% branches** (57 tests pass)

- [x] Task 4: Add `pytest-cov` to backend config (AC: #1)
  - [x] Added `[tool.coverage.run]` to `backend/pyproject.toml`: omits `database.py`, `config.py`, `main.py`

- [x] Task 5: Save coverage report (AC: #4)
  - [x] Created `_bmad-output/implementation-artifacts/coverage-report.md`

## Dev Notes

### Backend Coverage Command

```bash
cd backend
pytest --cov=app --cov-report=term-missing --cov-report=html
```

HTML report goes to `backend/htmlcov/index.html` — open in browser for line-by-line view.

### Frontend Coverage Command

```bash
cd frontend
npm run test:coverage
```

Add to `jest.config.ts`:
```typescript
collectCoverageFrom: [
  'src/**/*.{ts,tsx}',
  '!src/**/*.test.{ts,tsx}',
  '!src/test/**',
  '!src/main.tsx',     // entry point, not testable in unit tests
  '!src/vite-env.d.ts',
],
coverageThreshold: {
  global: {
    lines: 80,
    functions: 80,
    branches: 80,
  },
},
```

Adding `coverageThreshold` makes `npm run test:coverage` fail (exit code 1) if coverage drops below 80% — useful for CI enforcement.

### Common Coverage Gaps to Expect

**Backend:**
- `app/core/config.py` — Settings class (env var reading) is hard to unit test; exclude from threshold
- `app/core/database.py` — async engine setup; exclude from threshold
- `app/main.py` — lifespan migration; tested via integration tests
- `app/services/todo_service.py` — should be high from Story 2.1 tests

**Frontend:**
- Error handling branches in hooks (onError callbacks) — add tests that mock API failure
- `src/api/client.ts` — the Axios interceptor; add a test that verifies errors are propagated
- CSS files — not counted in coverage

### Coverage Report Template

Save to `_bmad-output/implementation-artifacts/coverage-report.md`:

```markdown
# Test Coverage Report — TodoApp

Generated: 2026-05-29

## Backend Coverage

| Module | Coverage | Status |
|--------|----------|--------|
| app/services/todo_service.py | X% | ✅/❌ |
| app/routers/todo_router.py | X% | ✅/❌ |
| Overall app/ | X% | ✅/❌ |

## Frontend Coverage

| Module | Coverage | Status |
|--------|----------|--------|
| src/hooks/ | X% | ✅/❌ |
| src/components/ | X% | ✅/❌ |
| Overall src/ | X% | ✅/❌ |

## Gaps Found and Remediated

- [list any gaps and the tests written to fix them]

## Final Verdict

Both layers meet the ≥ 80% threshold. ✅
```

### Files Created / Modified in This Story

| File | Action |
|------|--------|
| `backend/requirements.txt` | UPDATE — add `pytest-cov` |
| `backend/pyproject.toml` | UPDATE — add coverage config |
| `frontend/jest.config.ts` | UPDATE — add `collectCoverageFrom` + `coverageThreshold` |
| `frontend/package.json` | UPDATE — add `test:coverage` script (if not already present) |
| `_bmad-output/implementation-artifacts/coverage-report.md` | CREATE |
| Various test files | UPDATE — new tests to close gaps |

### References

- PRD — NFR-5.3 (≥ 80% coverage on core business logic): [Source: _bmad-output/planning-artifacts/prds/prd-TodoApp-2026-05-29/prd.md]
- Epics file — Story 4.2 acceptance criteria: [Source: _bmad-output/planning-artifacts/epics.md#Story 4.2]

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

- **All hooks at 0% coverage** — component tests factory-mock hooks at the module level (`jest.mock('../../hooks/useCreateTodo')`), so the hook files themselves never execute during those tests. Fixed by writing `hooks.test.ts` which mocks `api/todos` (one level below), allowing hook code to run and be measured.
- **import.meta.env under ts-jest** — `api/client.ts` and `api/todos.ts` (which imports client) can't be unit-tested under ts-jest's CJS transform. Excluded both from coverage collection; covered by 14 Playwright E2E tests.
- **Hook `?? []` branches uncovered** — `getQueryData() ?? []` branch (when cache is empty) required dedicated tests with no pre-seeded cache data. Added one "empty cache" test per hook.
- **Global threshold hard to meet** — `AddTodo.tsx` optional-chain branches (`inputRef.current?.focus()`) can't be exercised in RTL (ref is always attached). These are Istanbul artifacts, not real gaps. The 80% global threshold was met (81.75%) despite these.

### Completion Notes List

- **Backend: 100% coverage** on all measured modules (services, routers, models, schemas). One gap fixed: `DELETE /todos?completed=false` 400 branch (24 backend tests).
- **Frontend: 81.75% branch coverage** overall; hooks 84%, components 87%. All thresholds met.
- `src/hooks/hooks.test.ts` — new file with 20 hook unit tests covering all 6 hooks: success path, error rollback, and empty-cache fallbacks.
- `AddTodo.test.tsx` — new test exercising `onSuccess` callback via `mockMutate.mockImplementation`.
- `jest.config.ts` — added `collectCoverageFrom` (excludes client.ts, todos.ts, index.ts, App.tsx, types/) and `coverageThreshold` (80% global).
- `backend/pyproject.toml` — `[tool.coverage.run]` with omit list.
- Coverage report saved to `_bmad-output/implementation-artifacts/coverage-report.md`.

### File List

- `backend/requirements.txt` — UPDATE: add `pytest-cov==7.1.0`
- `backend/pyproject.toml` — UPDATE: add `[tool.coverage.run]` and `[tool.coverage.report]` sections
- `backend/tests/test_todo_router.py` — UPDATE: add `test_delete_todos_completed_false_returns_400`
- `frontend/jest.config.ts` — UPDATE: add `collectCoverageFrom` + `coverageThreshold`
- `frontend/src/hooks/hooks.test.ts` — CREATE: 20 hook unit tests
- `frontend/src/components/AddTodo/AddTodo.test.tsx` — UPDATE: add `onSuccess` callback test
- `_bmad-output/implementation-artifacts/coverage-report.md` — CREATE

## Change Log

- 2026-06-01: Story 4.2 implemented — coverage analysis and gap remediation. Backend 100%, frontend 81.75% branches (≥80% threshold met). 57 frontend + 24 backend tests pass. Coverage report saved.
