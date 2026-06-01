import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_session
from app.schemas.todo import TodoCreate, TodoRead, TodoUpdate
from app.services import todo_service

router = APIRouter(tags=["todos"])


@router.get("/todos", response_model=list[TodoRead])
async def list_todos(session: AsyncSession = Depends(get_session)) -> list[TodoRead]:
    return await todo_service.get_todos(session)


@router.post("/todos", response_model=TodoRead, status_code=201)
async def create_todo(
    data: TodoCreate, session: AsyncSession = Depends(get_session)
) -> TodoRead:
    return await todo_service.create_todo(session, data)


@router.patch("/todos/{todo_id}", response_model=TodoRead)
async def update_todo(
    todo_id: uuid.UUID,
    data: TodoUpdate,
    session: AsyncSession = Depends(get_session),
) -> TodoRead:
    return await todo_service.update_todo(session, todo_id, data)


@router.delete("/todos", status_code=204)
async def delete_completed_todos(
    completed: bool = Query(..., description="Must be true to bulk-delete completed todos"),
    session: AsyncSession = Depends(get_session),
) -> Response:
    if not completed:
        raise HTTPException(status_code=400, detail="completed query param must be true")
    await todo_service.delete_completed(session)
    return Response(status_code=204)


@router.delete("/todos/{todo_id}", status_code=204)
async def delete_todo(
    todo_id: uuid.UUID, session: AsyncSession = Depends(get_session)
) -> Response:
    await todo_service.delete_todo(session, todo_id)
    return Response(status_code=204)
