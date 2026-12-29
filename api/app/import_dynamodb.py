"""Loads the output of `aws dynamodb scan` into Postgres, from stdin.

    aws dynamodb scan --table-name recipe_manager --output json > export.json
    python -m app.import_dynamodb [--replace] < export.json

Everything is loaded in one transaction, so a failure changes nothing.
"""

import argparse
import asyncio
import json
import sys
from typing import Any

from pydantic import TypeAdapter
from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.db import build_engine, build_sessionmaker
from app.plan.models import PlanDay
from app.plan.schemas import Plan
from app.recipes.models import Recipe
from app.recipes.schemas import RecipeIn
from app.recipes.service import to_columns


def plain(value: dict[str, Any]) -> Any:
    """Converts DynamoDB's typed JSON, such as {"S": "text"}, to plain values."""
    ((kind, content),) = value.items()
    match kind:
        case "S" | "BOOL" | "N":
            return content
        case "NULL":
            return None
        case "L":
            return [plain(item) for item in content]
        case "M":
            return {key: plain(item) for key, item in content.items()}
    raise ValueError(f"Unexpected DynamoDB type {kind}")


def parse(export: dict[str, Any]) -> tuple[list[RecipeIn], Plan]:
    if export.get("NextToken") or export.get("LastEvaluatedKey"):
        raise ValueError("The export is only one page of the table")
    if len(export["Items"]) != export["Count"]:
        raise ValueError("The export doesn't have as many items as it says")

    recipes: list[RecipeIn] = []
    plan: Plan = {}
    for raw in export["Items"]:
        item = {key: plain(value) for key, value in raw.items()}
        match (item["item_type"], item["id"]):
            case ("recipe", _):
                recipes.append(RecipeIn.model_validate(item))
            case ("plan", "current"):
                plan = TypeAdapter(Plan).validate_python(item["plan"])
            case other:
                raise ValueError(f"Unexpected item {other}")
    return recipes, plan


async def load(session: AsyncSession, recipes: list[RecipeIn], plan: Plan, replace: bool) -> None:
    async with session.begin():
        if replace:
            await session.execute(delete(Recipe))
            await session.execute(delete(PlanDay))
        for model in (Recipe, PlanDay):
            if await session.scalar(select(func.count()).select_from(model)):
                raise ValueError(f"{model.__tablename__} isn't empty. Use --replace to overwrite it")
        session.add_all(Recipe(id=recipe.id, **to_columns(recipe)) for recipe in recipes)
        session.add_all(PlanDay(day=day, recipe=planned.recipe, notes=planned.notes) for day, planned in plan.items())


async def run(export: dict[str, Any], replace: bool) -> str:
    recipes, plan = parse(export)
    engine = build_engine(get_settings().database_url)
    try:
        async with build_sessionmaker(engine)() as session:
            await load(session, recipes, plan, replace)
    finally:
        await engine.dispose()
    return f"Imported {len(recipes)} recipes and {len(plan)} planned days"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Import a DynamoDB export from stdin.")
    parser.add_argument("--replace", action="store_true", help="delete what is there first")
    arguments = parser.parse_args()
    print(asyncio.run(run(json.load(sys.stdin), arguments.replace)))
