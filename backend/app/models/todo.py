from __future__ import annotations

import uuid
from datetime import datetime

from sqlmodel import Field, SQLModel


class Todo(SQLModel, table=True):
    __tablename__ = "todos"

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    text: str = Field(min_length=1, max_length=500)
    completed: bool = Field(default=False)
    order: int = Field(default=0, sa_column_kwargs={"name": "order"})
    created_at: datetime = Field(default_factory=datetime.utcnow)

    # Future extensibility: to add multi-user support, add this column via a new Alembic migration:
    # user_id: Optional[uuid.UUID] = Field(default=None, foreign_key="users.id", index=True)
