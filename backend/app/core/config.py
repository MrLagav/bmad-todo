from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql+asyncpg://todoapp:todoapp@db:5432/todoapp"

    model_config = {"env_file": ".env"}


settings = Settings()
