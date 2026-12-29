from fastapi import APIRouter, HTTPException, status

from app.auth import UserDep
from app.db import SessionDep
from app.recipes import service
from app.recipes.schemas import RecipeIn, RecipeListResponse, RecipeResponse

router = APIRouter(prefix="/recipes", tags=["recipes"])


def not_found() -> HTTPException:
    return HTTPException(status.HTTP_404_NOT_FOUND, "Recipe not found")


@router.get("")
async def get_all(session: SessionDep) -> RecipeListResponse:
    recipes = await service.list_recipes(session)
    return RecipeListResponse(count=len(recipes), recipes=recipes)


@router.get("/{recipe_id}")
async def get_one(recipe_id: str, session: SessionDep) -> RecipeResponse:
    recipe = await service.get_recipe(session, recipe_id)
    if recipe is None:
        raise not_found()
    return RecipeResponse(recipe=recipe)


@router.post("")
async def save(recipe: RecipeIn, session: SessionDep, user: UserDep) -> RecipeResponse:
    return RecipeResponse(recipe=await service.save_recipe(session, recipe, user))


@router.delete("/{recipe_id}")
async def delete(recipe_id: str, session: SessionDep, user: UserDep) -> dict[str, str]:
    if not await service.delete_recipe(session, recipe_id, user):
        raise not_found()
    return {}
