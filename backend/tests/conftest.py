import os

import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool
from sqlmodel import SQLModel

os.environ["TESTING"] = "1"  # must be set before app imports to skip Alembic

from app.core.database import get_session  # noqa: E402
from app.main import app  # noqa: E402
from app.models.todo import Todo  # noqa: E402, F401 — registers metadata

TEST_DATABASE_URL = os.environ.get(
    "TEST_DATABASE_URL",
    "postgresql+asyncpg://todoapp_test:todoapp_test@localhost:5433/todoapp_test",
)


@pytest_asyncio.fixture
async def db_session():
    # NullPool: no shared pool, so connections are bound to the current test's
    # event loop (avoids cross-loop reuse on Python 3.14 + pytest-asyncio).
    engine = create_async_engine(TEST_DATABASE_URL, poolclass=NullPool)

    # Fresh schema per test for isolation.
    async with engine.begin() as conn:
        await conn.run_sync(SQLModel.metadata.drop_all)
        await conn.run_sync(SQLModel.metadata.create_all)

    session_factory = async_sessionmaker(engine, expire_on_commit=False)
    # `async with` guarantees the session is closed on teardown — this releases
    # the transaction's table locks so the next test's drop_all does not block.
    async with session_factory() as session:
        yield session

    await engine.dispose()


@pytest_asyncio.fixture
async def client(db_session):
    async def override_get_session():
        yield db_session

    app.dependency_overrides[get_session] = override_get_session
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as c:
        yield c
    app.dependency_overrides.clear()
