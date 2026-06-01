import uuid

import pytest
from fastapi import HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.schemas.todo import TodoCreate, TodoUpdate
from app.services import todo_service


async def test_get_todos_empty(db_session: AsyncSession):
    todos = await todo_service.get_todos(db_session)
    assert todos == []


async def test_create_todo_assigns_order(db_session: AsyncSession):
    t1 = await todo_service.create_todo(db_session, TodoCreate(text="First"))
    t2 = await todo_service.create_todo(db_session, TodoCreate(text="Second"))
    assert t1.order == 0
    assert t2.order == 1


async def test_get_todos_sorted(db_session: AsyncSession):
    await todo_service.create_todo(db_session, TodoCreate(text="A"))
    await todo_service.create_todo(db_session, TodoCreate(text="B"))
    todos = await todo_service.get_todos(db_session)
    orders = [t.order for t in todos]
    assert orders == sorted(orders)


async def test_update_todo_partial(db_session: AsyncSession):
    todo = await todo_service.create_todo(db_session, TodoCreate(text="Original"))
    updated = await todo_service.update_todo(
        db_session, todo.id, TodoUpdate(completed=True)
    )
    assert updated.text == "Original"
    assert updated.completed is True


async def test_update_todo_not_found(db_session: AsyncSession):
    with pytest.raises(HTTPException) as exc_info:
        await todo_service.update_todo(
            db_session, uuid.uuid4(), TodoUpdate(text="x")
        )
    assert exc_info.value.status_code == 404


async def test_delete_todo_not_found(db_session: AsyncSession):
    with pytest.raises(HTTPException) as exc_info:
        await todo_service.delete_todo(db_session, uuid.uuid4())
    assert exc_info.value.status_code == 404


async def test_delete_completed_leaves_active(db_session: AsyncSession):
    active = await todo_service.create_todo(db_session, TodoCreate(text="Active"))
    done = await todo_service.create_todo(db_session, TodoCreate(text="Done"))
    await todo_service.update_todo(db_session, done.id, TodoUpdate(completed=True))

    await todo_service.delete_completed(db_session)

    todos = await todo_service.get_todos(db_session)
    ids = [t.id for t in todos]
    assert active.id in ids
    assert done.id not in ids


async def test_update_todo_order(db_session: AsyncSession):
    todo = await todo_service.create_todo(db_session, TodoCreate(text="Task"))
    assert todo.order == 0

    updated = await todo_service.update_todo(
        db_session, todo.id, TodoUpdate(order=5)
    )
    assert updated.order == 5
    assert updated.text == "Task"  # unchanged
