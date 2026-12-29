"""Every read and write of recipes goes through here, whatever asked for it."""

import logging
from uuid import uuid4

from sqlalchemy import delete, func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import User
from app.recipes.models import Recipe
from app.recipes.schemas import BookSource, RecipeIn, RecipeOut, WebsiteSource

logger = logging.getLogger(__name__)


def to_columns(recipe: RecipeIn) -> dict:
    source = recipe.source
    is_book = isinstance(source, BookSource)
    return {
        "name": recipe.name,
        "category": recipe.category.value,
        "difficulty": recipe.difficulty.value,
        "length": recipe.length.value,
        "source_type": source.type,
        "source_title": source.title if is_book else None,
        "source_page": source.page if is_book else None,
        "source_address": None if is_book else source.address,
        "ingredients": recipe.ingredients,
        "tags": recipe.tags,
    }


def to_schema(row: Recipe) -> RecipeOut:
    if row.source_type == "book":
        source = BookSource(type="book", title=row.source_title, page=row.source_page)
    else:
        source = WebsiteSource(type="website", address=row.source_address)
    return RecipeOut(
        id=row.id,
        name=row.name,
        source=source,
        ingredients=row.ingredients,
        tags=row.tags,
        difficulty=row.difficulty,
        length=row.length,
        category=row.category,
    )


async def list_recipes(session: AsyncSession) -> list[RecipeOut]:
    rows = await session.scalars(select(Recipe).order_by(Recipe.id))
    return [to_schema(row) for row in rows]


async def get_recipe(session: AsyncSession, recipe_id: str) -> RecipeOut | None:
    row = await session.get(Recipe, recipe_id)
    return to_schema(row) if row else None


async def save_recipe(session: AsyncSession, recipe: RecipeIn, user: User) -> RecipeOut:
    """Creates a recipe, or replaces the one with the same ID."""
    columns = to_columns(recipe)
    statement = insert(Recipe).values(
        id=recipe.id or str(uuid4()), **columns, created_by=user.email, updated_by=user.email
    )
    statement = statement.on_conflict_do_update(
        index_elements=[Recipe.id],
        set_={**columns, "updated_by": user.email, "updated_at": func.now()},
    ).returning(Recipe)
    row = (await session.scalars(statement, execution_options={"populate_existing": True})).one()
    await session.commit()
    logger.info("%s saved recipe %r", user.email, row.id)
    return to_schema(row)


async def delete_recipe(session: AsyncSession, recipe_id: str, user: User) -> bool:
    result = await session.execute(delete(Recipe).where(Recipe.id == recipe_id))
    await session.commit()
    if not result.rowcount:
        return False
    logger.info("%s deleted recipe %r", user.email, recipe_id)
    return True
