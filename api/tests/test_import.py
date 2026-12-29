from datetime import date

import pytest
from sqlalchemy import func, select

from app.import_dynamodb import load, parse
from app.plan.models import PlanDay
from app.recipes.models import Recipe
from tests.data import BOOK, RECIPE


def typed(value):
    match value:
        case None:
            return {"NULL": True}
        case str():
            return {"S": value}
        case int():
            return {"N": str(value)}
        case list():
            return {"L": [typed(item) for item in value]}
        case dict():
            return {"M": {key: typed(item) for key, item in value.items()}}


def export(*items):
    return {"Items": [{k: typed(v) for k, v in item.items()} for item in items], "Count": len(items)}


OLD_DAY = "2020-01-01"
EXPORT = export(
    {"item_type": "recipe", **RECIPE},
    {"item_type": "recipe", **RECIPE, "id": "book", "source": BOOK},
    {"item_type": "recipe", **RECIPE, "id": "none", "source": {"type": "website", "address": None}},
    {"item_type": "plan", "id": "current", "plan": {"2026-06-15": {"recipe": RECIPE, "notes": ""}, OLD_DAY: {}}},
)


async def test_import(client, sessions):
    async with sessions() as session:
        await load(session, *parse(EXPORT), replace=False)
    assert (await client.get("/api/v1/recipes/id")).json()["recipe"] == RECIPE
    assert (await client.get("/api/v1/recipes/book")).json()["recipe"]["source"] == BOOK
    async with sessions() as session:
        days = {row.day: row.recipe for row in await session.scalars(select(PlanDay))}
    assert days == {date(2026, 6, 15): RECIPE, date(2020, 1, 1): {}}


async def test_only_replaces_when_asked(sessions):
    async with sessions() as session:
        await load(session, *parse(EXPORT), replace=False)
    async with sessions() as session:
        with pytest.raises(ValueError, match="isn't empty"):
            await load(session, *parse(EXPORT), replace=False)
    async with sessions() as session:
        await load(session, *parse(export({"item_type": "recipe", **RECIPE})), replace=True)
        assert await session.scalar(select(func.count()).select_from(Recipe)) == 1
        assert await session.scalar(select(func.count()).select_from(PlanDay)) == 0


@pytest.mark.parametrize(
    "bad",
    [
        {**EXPORT, "NextToken": "more"},
        {**EXPORT, "Count": 99},
        export({"item_type": "other", "id": "id"}),
        export({"item_type": "recipe", "id": "id", "name": "Only a name"}),
    ],
)
def test_refuses_what_it_cant_read(bad):
    with pytest.raises(ValueError):
        parse(bad)
