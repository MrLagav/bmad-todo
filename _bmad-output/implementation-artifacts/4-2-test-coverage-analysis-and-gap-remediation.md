# Story 4.2: Test Coverage Analysis & Gap Remediation

Status: ready-for-dev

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

- [ ] Task 1: Add coverage dependencies (AC: #1, #2)
  - [ ] Backend: `pip install pytest-cov` (add to `requirements.txt`)
  - [ ] Frontend: add `"test:coverage": "jest --coverage"` to `package.json` scripts

- [ ] Task 2: Run backend coverage and identify gaps (AC: #1)
  - [ ] `cd backend && pytest --cov=app --cov-report=term-missing`
  - [ ] Note every file with < 80% coverage
  - [ ] Write additional tests to close gaps

- [ ] Task 3: Run frontend coverage and identify gaps (AC: #2)
  - [ ] `cd frontend && npm run test:coverage`
  - [ ] Note every file in `src/hooks/` and `src/components/` below 80%
  - [ ] Write additional tests to close gaps

- [ ] Task 4: Add `pytest-cov` to backend config (AC: #1)
  - [ ] Add to `backend/pyproject.toml`:
    ```toml
    [tool.coverage.run]
    source = ["app"]
    omit = ["app/core/database.py"]  # engine setup not testable without live DB
    ```

- [ ] Task 5: Save coverage report (AC: #4)
  - [ ] Create `_bmad-output/implementation-artifacts/coverage-report.md` with findings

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

### Completion Notes List

### File List
