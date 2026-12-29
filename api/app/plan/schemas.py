from datetime import date
from typing import Any

from pydantic import BaseModel, field_validator


class PlannedDay(BaseModel):
    recipe: dict[str, Any] = {}
    notes: str = ""

    @field_validator("recipe", mode="before")
    @classmethod
    def recipe_defaults_to_empty(cls, value: Any) -> Any:
        return {} if value is None else value

    @field_validator("notes", mode="before")
    @classmethod
    def notes_default_to_empty(cls, value: Any) -> Any:
        return "" if value is None else value


type Plan = dict[date, PlannedDay]
type PlanChanges = dict[date, PlannedDay | None]


class PlanResponse(BaseModel):
    plan: Plan
