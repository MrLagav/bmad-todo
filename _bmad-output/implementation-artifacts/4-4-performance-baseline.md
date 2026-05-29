# Story 4.4: Performance Baseline

Status: ready-for-dev

## Story

As a developer,
I want to measure and document application performance under normal local conditions,
so that regressions can be detected and the app meets the < 200ms API response target.

## Acceptance Criteria

1. Chrome DevTools MCP measures API response times for all five endpoints; all respond in < 200ms locally.
2. The frontend loads and renders with 20+ todos without jank or blocking.
3. Performance findings documented in `_bmad-output/implementation-artifacts/performance-report.md`.

## Tasks / Subtasks

- [ ] Task 1: Seed the database with 20+ todos (AC: #2)
  - [ ] Use `curl` or a script to POST 20 todos via the API

- [ ] Task 2: Measure API response times via Chrome DevTools MCP (AC: #1)
  - [ ] Open Chrome DevTools MCP → Network tab
  - [ ] Perform: load list, create todo, update todo, delete todo, bulk delete
  - [ ] Record response times for each operation

- [ ] Task 3: Measure frontend rendering with 20+ todos (AC: #2)
  - [ ] Use Chrome DevTools MCP → Performance tab
  - [ ] Record page load with 20 todos
  - [ ] Identify any long tasks (>50ms) or layout shifts

- [ ] Task 4: Document findings (AC: #3)
  - [ ] Create `_bmad-output/implementation-artifacts/performance-report.md`
  - [ ] If any endpoint exceeds 200ms, investigate and fix before marking done

## Dev Notes

### Seeding 20 Todos via Shell Script

```bash
for i in $(seq 1 20); do
  curl -s -X POST http://localhost:8000/todos \
    -H "Content-Type: application/json" \
    -d "{\"text\": \"Todo item $i\"}" > /dev/null
done
echo "Seeded 20 todos"
```

### API Response Time Measurement

Use Chrome DevTools MCP to open the app and record network requests. Alternatively, use `curl` timing:

```bash
# Time a GET /todos request
curl -s -o /dev/null -w "Total: %{time_total}s\n" http://localhost:8000/todos

# Time a POST /todos
curl -s -o /dev/null -w "Total: %{time_total}s\n" \
  -X POST http://localhost:8000/todos \
  -H "Content-Type: application/json" \
  -d '{"text": "Timing test"}'
```

Expected: < 0.2s (200ms) for all operations locally.

### What Counts as a Performance Issue

- Any API endpoint consistently > 200ms on local hardware → investigate query, add index if needed
- Initial page render with 20 todos > 1s → investigate component re-renders, React DevTools Profiler
- Long tasks > 50ms during drag-and-drop → check dnd-kit animation, reduce re-renders

### Performance Report Template

```markdown
# Performance Report — TodoApp

Date: 2026-05-29
Environment: Local Docker Compose (Apple M-series / Intel — note hardware)
Test data: 20 todos in database

## API Response Times

| Endpoint | Method | Avg Response Time | Status |
|----------|--------|-------------------|--------|
| /todos | GET | Xms | ✅/❌ |
| /todos | POST | Xms | ✅/❌ |
| /todos/{id} | PATCH | Xms | ✅/❌ |
| /todos/{id} | DELETE | Xms | ✅/❌ |
| /todos?completed=true | DELETE | Xms | ✅/❌ |

## Frontend Rendering

| Scenario | Time | Notes |
|----------|------|-------|
| Initial load (20 todos) | Xms | |
| Add todo (optimistic) | instant | |
| Complete todo (optimistic) | instant | |
| Drag reorder | Xms | |

## Issues Found

[Document any issues and resolutions]

## Verdict

All API endpoints respond in < 200ms. Frontend renders without jank. ✅
```

### Files Created in This Story

| File | Action |
|------|--------|
| `_bmad-output/implementation-artifacts/performance-report.md` | CREATE |

### References

- PRD — NFR-1.2 (API < 200ms locally): [Source: _bmad-output/planning-artifacts/prds/prd-TodoApp-2026-05-29/prd.md]
- Epics file — AR-18 (Chrome DevTools MCP for performance): [Source: _bmad-output/planning-artifacts/epics.md#Additional Requirements]
- Epics file — Story 4.4 acceptance criteria: [Source: _bmad-output/planning-artifacts/epics.md#Story 4.4]

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

### File List
