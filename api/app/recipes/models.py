from sqlalchemy import ARRAY, CheckConstraint, Integer, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Audited, Base


class Recipe(Audited, Base):
    __tablename__ = "recipes"
    __table_args__ = (
        CheckConstraint(
            "category IN ('vegan', 'vegetarian', 'fish', 'meat', 'side', 'dessert', 'drink')",
            name="recipes_category_check",
        ),
        CheckConstraint("difficulty IN ('easy', 'medium', 'hard')", name="recipes_difficulty_check"),
        CheckConstraint("length IN ('under_30', 'under_60', 'over_60')", name="recipes_length_check"),
        # A website's address can be missing, because the frontend's edit form can send one without it.
        CheckConstraint(
            "source_type = 'website' OR "
            "(source_type = 'book' AND source_title IS NOT NULL AND source_page IS NOT NULL)",
            name="recipes_source_check",
        ),
    )

    # Text, not a UUID, because clients can choose the ID.
    id: Mapped[str] = mapped_column(Text, primary_key=True)
    name: Mapped[str] = mapped_column(Text)
    category: Mapped[str] = mapped_column(Text)
    difficulty: Mapped[str] = mapped_column(Text)
    length: Mapped[str] = mapped_column(Text)
    source_type: Mapped[str] = mapped_column(Text)
    source_title: Mapped[str | None] = mapped_column(Text)
    source_page: Mapped[int | None] = mapped_column(Integer)
    source_address: Mapped[str | None] = mapped_column(Text)
    ingredients: Mapped[list[str]] = mapped_column(ARRAY(Text))
    tags: Mapped[list[str]] = mapped_column(ARRAY(Text))
