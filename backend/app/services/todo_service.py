import uuid

from fastapi import HTTPException
from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.todo import Todo
from app.schemas.todo import TodoCreate, TodoUpdate


async def get_todos(session: AsyncSession) -> list[Todo]:
    result = await session.execute(select(Todo).order_by(Todo.order))
    return list(result.scalars().all())


async def create_todo(session: AsyncSession, data: TodoCreate) -> Todo:
    count_result = await session.execute(select(func.count()).select_from(Todo))
    count = count_result.scalar() or 0

    todo = Todo(text=data.text, order=count)
    session.add(todo)
    await session.commit()
    await session.refresh(todo)
    return todo


async def update_todo(
    session: AsyncSession, todo_id: uuid.UUID, data: TodoUpdate
) -> Todo:
    todo = await session.get(Todo, todo_id)
    if todo is None:
        raise HTTPException(status_code=404, detail="Todo not found")

    update_fields = data.model_dump(exclude_unset=True)
    for field, value in update_fields.items():
        setattr(todo, field, value)

    session.add(todo)
    await session.commit()
    await session.refresh(todo)
    return todo


async def delete_todo(session: AsyncSession, todo_id: uuid.UUID) -> None:
    todo = await session.get(Todo, todo_id)
    if todo is None:
        raise HTTPException(status_code=404, detail="Todo not found")

    await session.delete(todo)
    await session.commit()


async def delete_completed(session: AsyncSession) -> int:
    result = await session.execute(
        delete(Todo).where(Todo.completed == True).returning(Todo.id)  # noqa: E712
    )
    await session.commit()
    return len(result.all())
