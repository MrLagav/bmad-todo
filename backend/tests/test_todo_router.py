from httpx import AsyncClient


async def test_create_todo(client: AsyncClient):
    response = await client.post("/todos", json={"text": "Buy milk"})
    assert response.status_code == 201
    data = response.json()
    assert data["text"] == "Buy milk"
    assert data["completed"] is False
    assert "id" in data
    assert "order" in data
    assert "created_at" in data


async def test_list_todos_empty(client: AsyncClient):
    response = await client.get("/todos")
    assert response.status_code == 200
    assert response.json() == []


async def test_list_todos_ordered(client: AsyncClient):
    await client.post("/todos", json={"text": "First"})
    await client.post("/todos", json={"text": "Second"})
    await client.post("/todos", json={"text": "Third"})

    response = await client.get("/todos")
    assert response.status_code == 200
    todos = response.json()
    assert len(todos) == 3
    orders = [t["order"] for t in todos]
    assert orders == sorted(orders), "Todos must be returned in ascending order"


async def test_update_todo_text(client: AsyncClient):
    create = await client.post("/todos", json={"text": "Original"})
    todo_id = create.json()["id"]

    response = await client.patch(f"/todos/{todo_id}", json={"text": "Updated"})
    assert response.status_code == 200
    assert response.json()["text"] == "Updated"


async def test_update_todo_completed(client: AsyncClient):
    create = await client.post("/todos", json={"text": "Task"})
    todo_id = create.json()["id"]

    response = await client.patch(f"/todos/{todo_id}", json={"completed": True})
    assert response.status_code == 200
    assert response.json()["completed"] is True


async def test_update_todo_not_found(client: AsyncClient):
    fake_id = "00000000-0000-0000-0000-000000000000"
    response = await client.patch(f"/todos/{fake_id}", json={"text": "x"})
    assert response.status_code == 404
    assert response.json()["detail"] == "Todo not found"


async def test_delete_todo(client: AsyncClient):
    create = await client.post("/todos", json={"text": "Delete me"})
    todo_id = create.json()["id"]

    response = await client.delete(f"/todos/{todo_id}")
    assert response.status_code == 204

    list_response = await client.get("/todos")
    ids = [t["id"] for t in list_response.json()]
    assert todo_id not in ids


async def test_delete_todo_not_found(client: AsyncClient):
    fake_id = "00000000-0000-0000-0000-000000000000"
    response = await client.delete(f"/todos/{fake_id}")
    assert response.status_code == 404


async def test_bulk_delete_completed(client: AsyncClient):
    r1 = await client.post("/todos", json={"text": "Active"})
    r2 = await client.post("/todos", json={"text": "Done"})
    done_id = r2.json()["id"]
    await client.patch(f"/todos/{done_id}", json={"completed": True})

    response = await client.delete("/todos?completed=true")
    assert response.status_code == 204

    todos = (await client.get("/todos")).json()
    ids = [t["id"] for t in todos]
    assert r1.json()["id"] in ids
    assert done_id not in ids


async def test_reorder_todo(client: AsyncClient):
    create = await client.post("/todos", json={"text": "Task"})
    todo_id = create.json()["id"]

    response = await client.patch(f"/todos/{todo_id}", json={"order": 99})
    assert response.status_code == 200
    assert response.json()["order"] == 99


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


async def test_reorder_nonexistent_todo(client: AsyncClient):
    response = await client.patch(
        "/todos/00000000-0000-0000-0000-000000000000", json={"order": 0}
    )
    assert response.status_code == 404


async def test_delete_todos_completed_false_returns_400(client: AsyncClient):
    response = await client.delete("/todos?completed=false")
    assert response.status_code == 400
