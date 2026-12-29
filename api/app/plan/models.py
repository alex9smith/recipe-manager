from datetime import date
from typing import Any

from sqlalchemy import Date, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Audited, Base


class PlanDay(Audited, Base):
    __tablename__ = "plan_days"

    day: Mapped[date] = mapped_column(Date, primary_key=True)
    # A copy of the recipe when it was planned, so later edits and deletions don't change the plan. Can be empty.
    recipe: Mapped[dict[str, Any]] = mapped_column(JSONB)
    notes: Mapped[str] = mapped_column(Text)
