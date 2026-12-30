from datetime import date
from enum import StrEnum
from typing import Annotated, Literal

from pydantic import BaseModel, Field, field_serializer

MAX_INTEGER = 2**31 - 1


class Category(StrEnum):
    VEGAN = "vegan"
    VEGETARIAN = "vegetarian"
    FISH = "fish"
    MEAT = "meat"
    SIDE = "side"
    DESSERT = "dessert"
    DRINK = "drink"


class Difficulty(StrEnum):
    EASY = "easy"
    MEDIUM = "medium"
    HARD = "hard"


class Length(StrEnum):
    UNDER_30 = "under_30"
    UNDER_60 = "under_60"
    OVER_60 = "over_60"


# The frontend sends every source field, with null for those that don't apply. Pydantic ignores the extra ones.
class BookSource(BaseModel):
    type: Literal["book"]
    title: str
    page: Annotated[int, Field(ge=-MAX_INTEGER, le=MAX_INTEGER)]

    @field_serializer("page")
    def page_as_string(self, page: int) -> str:
        return str(page)


class WebsiteSource(BaseModel):
    type: Literal["website"]
    # Has to be sent, but can be null: the frontend's edit form can leave it out of a website recipe.
    address: str | None


class RecipeFields(BaseModel):
    name: str
    source: Annotated[BookSource | WebsiteSource, Field(discriminator="type")]
    ingredients: list[str]
    tags: list[str]
    difficulty: Difficulty
    length: Length
    category: Category


class RecipeIn(RecipeFields):
    id: Annotated[str, Field(min_length=1)] | None = None


class RecipeOut(RecipeFields):
    id: str


class RecipeResponse(BaseModel):
    recipe: RecipeOut


class RecipeDetailsResponse(RecipeResponse):
    last_had: date | None


class RecipeListResponse(BaseModel):
    count: int
    recipes: list[RecipeOut]
    # By recipe ID. Leaves out recipes that haven't been planned before today.
    last_had: dict[str, date]
