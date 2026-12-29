import os
from collections.abc import AsyncIterator, Callable
from pathlib import Path

import psycopg
import pytest
from alembic import command
from alembic.config import Config
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.config import Settings
from app.db import build_engine, build_sessionmaker
from app.main import create_app
from tests.data import USER

DATABASE_URL = os.environ.get("TEST_DATABASE_URL", "postgresql+psycopg://recipes:recipes@localhost:5433/recipes_test")


def make_settings(**values) -> Settings:
    # _env_file=None keeps a developer's own .env out of the tests.
    return Settings(_env_file=None, **{"database_url": DATABASE_URL, **values})


def client_for(app: FastAPI) -> AsyncClient:
    return AsyncClient(transport=ASGITransport(app=app), base_url="http://test")


@pytest.fixture(scope="session")
def database_url() -> str:
    """A database with the real migrations applied. Every test empties it, so it has to be a test one."""
    name = DATABASE_URL.rsplit("/", 1)[1]
    assert name.endswith("_test"), "The test database's name has to end in _test"
    server = DATABASE_URL.replace("+psycopg", "").rsplit("/", 1)[0]
    with psycopg.connect(f"{server}/postgres", autocommit=True) as connection:
        if not connection.execute("SELECT 1 FROM pg_database WHERE datname = %s", [name]).fetchone():
            connection.execute(f'CREATE DATABASE "{name}"')

    config = Config(str(Path(__file__).parent.parent / "alembic.ini"))
    config.attributes["database_url"] = DATABASE_URL
    command.downgrade(config, "base")
    command.upgrade(config, "head")
    return DATABASE_URL


@pytest.fixture
async def sessions(database_url: str) -> AsyncIterator[async_sessionmaker[AsyncSession]]:
    engine = build_engine(database_url)
    async with engine.begin() as connection:
        await connection.execute(text("TRUNCATE recipes, plan_days"))
    yield build_sessionmaker(engine)
    await engine.dispose()


@pytest.fixture
async def make_client(sessions) -> AsyncIterator[Callable[..., AsyncClient]]:
    opened = []

    def make(**values) -> AsyncClient:
        app = create_app(make_settings(**{"dev_user_email": USER, **values}))
        opened.append((app, client_for(app)))
        return opened[-1][1]

    yield make
    for app, client in opened:
        await client.aclose()
        await app.state.sessionmaker.kw["bind"].dispose()


@pytest.fixture
def client(make_client) -> AsyncClient:
    return make_client()
