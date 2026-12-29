import asyncio

import pytest
from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from sqlalchemy import create_engine

from app.db import Base


async def test_health(client):
    assert (await client.get("/health")).json() == {"status": "ok"}


async def test_health_without_a_database(make_client):
    client = make_client(database_url="postgresql+psycopg://nobody:x@localhost:1/none")
    assert (await client.get("/health")).status_code == 503


async def test_models_match_the_migrations(database_url):
    def compare():
        with create_engine(database_url).connect() as connection:
            return compare_metadata(MigrationContext.configure(connection), Base.metadata)

    assert await asyncio.to_thread(compare) == []


PREFLIGHT = {"Origin": "http://localhost:3000", "Access-Control-Request-Method": "DELETE"}


async def test_no_cors_by_default(client):
    assert "access-control-allow-origin" not in (await client.options("/api/v1/plan", headers=PREFLIGHT)).headers


async def test_cors_for_listed_origins(make_client):
    client = make_client(cors_origins="http://localhost:3000, http://localhost:4000")
    response = await client.options("/api/v1/plan", headers=PREFLIGHT)
    assert response.headers["access-control-allow-origin"] == "http://localhost:3000"
    refused = await client.options("/api/v1/plan", headers={**PREFLIGHT, "Origin": "http://evil.test"})
    assert "access-control-allow-origin" not in refused.headers


@pytest.fixture
def frontend(tmp_path, make_client):
    (tmp_path / "assets").mkdir()
    (tmp_path / "index.html").write_text("<html>app</html>")
    (tmp_path / "favicon.ico").write_bytes(b"\x00__OAUTH_CLIENT_ID__")
    (tmp_path / "assets/app.js").write_text('a="__OAUTH_CLIENT_ID__";b="__ALLOWED_USER_EMAILS__"')

    def make(**values):
        return make_client(frontend_dir=str(tmp_path), **values)

    return make


async def test_frontend_settings_are_filled_in(frontend):
    client = frontend(oauth_client_id="1-a.apps.example.com", allowed_user_emails="a@x.com, b+c@x.com")
    response = await client.get("/assets/app.js")
    assert response.text == 'a="1-a.apps.example.com";b="a@x.com,b+c@x.com"'
    assert "javascript" in response.headers["content-type"]
    assert (await client.get("/favicon.ico")).content == b"\x00__OAUTH_CLIENT_ID__"


async def test_frontend_refuses_values_that_could_run_as_code(frontend):
    with pytest.raises(ValueError, match="aren't allowed"):
        frontend(oauth_client_id='";alert(1)//')


@pytest.mark.parametrize("path", ["/", "/index.html", "/recipes/123", "/plan", "/login"])
async def test_pages_get_the_frontend(frontend, path):
    response = await frontend().get(path)
    assert (response.status_code, response.text) == (200, "<html>app</html>")
    assert response.headers["cache-control"] == "no-cache"


@pytest.mark.parametrize("path", ["/api", "/api/v1/missing", "/assets/missing.js"])
async def test_missing_files_and_api_routes_arent_pages(frontend, path):
    response = await frontend().get(path)
    assert (response.status_code, response.json()) == (404, {"detail": "Not Found"})


async def test_api_and_health_come_before_the_frontend(frontend):
    client = frontend()
    assert (await client.get("/api/v1/plan")).json() == {"plan": {}}
    assert (await client.get("/health")).json() == {"status": "ok"}


async def test_unchanged_files_arent_sent_again(frontend):
    client = frontend()
    etag = (await client.get("/")).headers["etag"]
    assert (await client.get("/", headers={"If-None-Match": f"W/{etag}"})).status_code == 304
    assert (await client.get("/", headers={"If-None-Match": '"other"'})).status_code == 200
