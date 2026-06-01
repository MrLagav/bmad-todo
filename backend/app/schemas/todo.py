from __future__ import annotations

import uuid
from datetime import datetime

from sqlmodel import SQLModel


class TodoCreate(SQLModel):
    text: str


class TodoUpdate(SQLModel):
    text: str | None = None
    completed: bool | None = None
    order: int | None = None


class TodoRead(SQLModel):
    id: uuid.UUID
    text: str
    completed: bool
    order: int
    created_at: datetime
