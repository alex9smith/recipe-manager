import pytest
from sqlalchemy import select

from app.recipes.models import Recipe
from tests.data import BOOK, RECIPE, USER

URL = "/api/v1/recipes"


async def test_empty_list(client):
    response = await client.get(URL)
    assert response.status_code == 200
    assert response.json() == {"count": 0, "recipes": [], "last_had": {}}


async def test_save_then_read(client):
    saved = await client.post(URL, json=RECIPE)
    assert saved.status_code == 200
    assert saved.json() == {"recipe": RECIPE}
    assert (await client.get(f"{URL}/id")).json() == {"recipe": RECIPE, "last_had": None}
    assert (await client.get(URL)).json() == {"count": 1, "recipes": [RECIPE], "last_had": {}}


async def test_generates_an_id(client):
    recipe = {key: value for key, value in RECIPE.items() if key != "id"}
    first = (await client.post(URL, json=recipe)).json()["recipe"]
    second = (await client.post(URL, json=recipe)).json()["recipe"]
    assert first["id"] and first["id"] != second["id"]
    assert first == {**recipe, "id": first["id"]}


async def test_same_id_replaces(client, sessions):
    await client.post(URL, json=RECIPE)
    changed = {**RECIPE, "name": "Stew", "source": BOOK, "ingredients": []}
    assert (await client.post(URL, json=changed)).json() == {"recipe": changed}
    assert (await client.get(URL)).json() == {"count": 1, "recipes": [changed], "last_had": {}}
    async with sessions() as session:
        row = (await session.scalars(select(Recipe))).one()
    assert row.source_address is None
    assert row.updated_at > row.created_at


async def test_records_who_made_changes(make_client, sessions):
    await make_client().post(URL, json=RECIPE)
    await make_client(dev_user_email="Other@Example.com").post(URL, json=RECIPE)
    async with sessions() as session:
        row = (await session.scalars(select(Recipe))).one()
    assert (row.created_by, row.updated_by) == (USER, "other@example.com")


async def test_form_sends_null_for_unused_book_fields(client):
    source = {"type": "book", "title": "A book", "page": "12", "address": None}
    response = await client.post(URL, json={**RECIPE, "source": source})
    assert response.json()["recipe"]["source"] == BOOK


async def test_form_can_send_a_website_without_an_address(client):
    source = {"type": "website", "address": None, "title": "A book", "page": "12"}
    response = await client.post(URL, json={**RECIPE, "source": source})
    assert response.status_code == 200
    assert response.json()["recipe"]["source"] == {"type": "website", "address": None}
    assert (await client.get(f"{URL}/id")).json()["recipe"]["source"] == {"type": "website", "address": None}


@pytest.mark.parametrize("field", ["name", "source", "ingredients", "tags", "difficulty", "length", "category"])
async def test_missing_field(client, field):
    recipe = {key: value for key, value in RECIPE.items() if key != field}
    assert (await client.post(URL, json=recipe)).status_code == 422


@pytest.mark.parametrize(
    "change",
    [
        {"difficulty": "impossible"},
        {"length": "5"},
        {"category": "soup"},
        {"source": {"address": "no type"}},
        {"source": {"type": "magazine"}},
        {"source": {"type": "website"}},
        {"source": {"type": "book", "title": "No page"}},
        {"source": {"type": "book", "title": "A book", "page": ""}},
        {"source": {"type": "book", "title": "A book", "page": "99999999999"}},
    ],
)
async def test_bad_value(client, change):
    assert (await client.post(URL, json={**RECIPE, **change})).status_code == 422


async def test_delete(client):
    await client.post(URL, json=RECIPE)
    response = await client.delete(f"{URL}/id")
    assert (response.status_code, response.json()) == (200, {})
    assert (await client.get(f"{URL}/id")).status_code == 404
    assert (await client.delete(f"{URL}/id")).status_code == 404
