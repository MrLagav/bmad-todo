import asyncio
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from alembic import command
from alembic.config import Config
from app.routers.todo_router import router as todo_router


def _run_migrations() -> None:
    if os.environ.get("TESTING") == "1":
        return
    alembic_cfg = Config("alembic.ini")
    command.upgrade(alembic_cfg, "head")


@asynccontextmanager
async def lifespan(app: FastAPI):
    if os.environ.get("TESTING") != "1":
        # run_in_executor gives Alembic its own event loop so asyncio.run()
        # inside env.py doesn't conflict with FastAPI's running loop.
        loop = asyncio.get_running_loop()
        await loop.run_in_executor(None, _run_migrations)
    yield


app = FastAPI(title="TodoApp API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(todo_router)


@app.get("/health")
async def health():
    return {"status": "ok"}
