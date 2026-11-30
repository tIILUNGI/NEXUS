from collections.abc import AsyncGenerator
from pathlib import Path

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from app.core.config import get_settings


class Base(DeclarativeBase):
    pass


settings = get_settings()

connect_args = {}
if settings.database_url.startswith("sqlite"):
    connect_args = {"check_same_thread": False}
    # Ensure relative sqlite path resolves under backend/
    db_path = settings.database_url.replace("sqlite+aiosqlite:///", "")
    if db_path.startswith("./"):
        absolute = Path(__file__).resolve().parents[2] / db_path.replace("./", "")
        settings_url = f"sqlite+aiosqlite:///{absolute.as_posix()}"
    else:
        settings_url = settings.database_url
else:
    settings_url = settings.database_url

engine = create_async_engine(
    settings_url,
    echo=settings.app_env == "development",
    pool_pre_ping=not settings_url.startswith("sqlite"),
    connect_args=connect_args,
)
AsyncSessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        yield session


async def init_db() -> None:
    from app import models  # noqa: F401

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
