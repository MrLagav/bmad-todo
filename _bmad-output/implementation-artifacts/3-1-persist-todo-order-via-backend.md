# Story 3.1: Persist Todo Order via Backend

Status: ready-for-dev

## Story

As a developer,
I want the backend to support updating a todo's position,
so that the frontend can persist drag-and-drop order changes across sessions.

## Acceptance Criteria

1. `PATCH /todos/{id}` with `{"order": 2}` returns `200` with the updated todo reflecting the new `order` value.
2. `GET /todos` always returns todos sorted by `order` ascending.
3. Two todos with swapped orders via `PATCH` appear in the updated order on the next `GET /todos`.
4. Integration tests cover: valid reorder, invalid id (404), order persistence verified via subsequent GET.
5. Ruff passes on all backend files.

## Tasks / Subtasks

- [ ] Task 1: Verify PATCH endpoint handles `order` field (AC: #1–#3)
  - [ ] The `TodoUpdate` schema from Story 2.1 already has `order: Optional[int]`
  - [ ] The `update_todo` service from Story 2.1 already uses `model_dump(exclude_unset=True)` — `order` updates work out of the box
  - [ ] Confirm with: `curl -X PATCH http://localhost:8000/todos/{id} -H "Content-Type: application/json" -d '{"order": 0}'`

- [ ] Task 2: Add reorder integration tests to `tests/test_todo_router.py` (AC: #4)
  - [ ] `test_reorder_todo` — PATCH with order, verify response
  - [ ] `test_get_todos_respects_order_after_reorder` — swap two orders, GET returns in new order
  - [ ] `test_reorder_nonexistent_todo` — 404

- [ ] Task 3: Add reorder service tests to `tests/test_todo_service.py` (AC: #4, #5)
  - [ ] `test_update_todo_order` — verify order field updates correctly

- [ ] Task 4: `ruff check .` passes (AC: #5)

## Dev Notes

### This Story is Primarily Tests

The backend endpoint already supports `order` updates because Story 2.1 implemented `PATCH /todos/{id}` with the full `TodoUpdate` schema (which includes `order: Optional[int]`). The `update_todo` service applies `exclude_unset=True` partial updates, so `{"order": 2}` already works.

**The only deliverable is tests** that explicitly cover the reorder use case. No production code changes are required unless a bug is found during testing.

### New Tests for `tests/test_todo_router.py`

```python
@pytest.mark.asyncio
async def test_reorder_todo(client: AsyncClient):
    create = await client.post("/todos", json={"text": "Task"})
    todo_id = create.json()["id"]

    response = await client.patch(f"/todos/{todo_id}", json={"order": 99})
    assert response.status_code == 200
    assert response.json()["order"] == 99


@pytest.mark.asyncio
async def test_get_todos_respects_order_after_reorder(client: AsyncClient):
    r1 = await client.post("/todos", json={"text": "First"})
    r2 = await client.post("/todos", json={"text": "Second"})
    id1 = r1.json()["id"]
    id2 = r2.json()["id"]

    # Swap orders: First gets order 1, Second gets order 0
    await client.patch(f"/todos/{id1}", json={"order": 1})
    await client.patch(f"/todos/{id2}", json={"order": 0})

    todos = (await client.get("/todos")).json()
    assert todos[0]["id"] == id2  # Second is now first
    assert todos[1]["id"] == id1  # First is now second


@pytest.mark.asyncio
async def test_reorder_nonexistent_todo(client: AsyncClient):
    response = await client.patch(
        "/todos/00000000-0000-0000-0000-000000000000", json={"order": 0}
    )
    assert response.status_code == 404
```

### New Test for `tests/test_todo_service.py`

```python
@pytest.mark.asyncio
async def test_update_todo_order(db_session: AsyncSession):
    todo = await todo_service.create_todo(db_session, TodoCreate(text="Task"))
    assert todo.order == 0

    updated = await todo_service.update_todo(
        db_session, todo.id, TodoUpdate(order=5)
    )
    assert updated.order == 5
    assert updated.text == "Task"  # unchanged
```

### Files Modified in This Story

| File | Action |
|------|--------|
| `backend/tests/test_todo_router.py` | UPDATE — add 3 reorder tests |
| `backend/tests/test_todo_service.py` | UPDATE — add 1 order test |

No production code changes.

### References

- Architecture spec — integer order field, `order` sorted GET: [Source: _bmad-output/planning-artifacts/architecture.md#Data Architecture]
- Epics file — Story 3.1 acceptance criteria: [Source: _bmad-output/planning-artifacts/epics.md#Story 3.1]

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

### File List
