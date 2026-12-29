"""Create recipes and plan_days"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def audit_columns() -> list[sa.Column]:
    now = sa.text("now()")
    return [
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=now, nullable=False),
        sa.Column("created_by", sa.Text()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=now, nullable=False),
        sa.Column("updated_by", sa.Text()),
    ]


def upgrade() -> None:
    op.create_table(
        "recipes",
        sa.Column("id", sa.Text(), primary_key=True),
        sa.Column("name", sa.Text(), nullable=False),
        sa.Column("category", sa.Text(), nullable=False),
        sa.Column("difficulty", sa.Text(), nullable=False),
        sa.Column("length", sa.Text(), nullable=False),
        sa.Column("source_type", sa.Text(), nullable=False),
        sa.Column("source_title", sa.Text()),
        sa.Column("source_page", sa.Integer()),
        sa.Column("source_address", sa.Text()),
        sa.Column("ingredients", postgresql.ARRAY(sa.Text()), nullable=False),
        sa.Column("tags", postgresql.ARRAY(sa.Text()), nullable=False),
        *audit_columns(),
        sa.CheckConstraint(
            "category IN ('vegan', 'vegetarian', 'fish', 'meat', 'side', 'dessert', 'drink')",
            name="recipes_category_check",
        ),
        sa.CheckConstraint("difficulty IN ('easy', 'medium', 'hard')", name="recipes_difficulty_check"),
        sa.CheckConstraint("length IN ('under_30', 'under_60', 'over_60')", name="recipes_length_check"),
        sa.CheckConstraint(
            "source_type = 'website' OR "
            "(source_type = 'book' AND source_title IS NOT NULL AND source_page IS NOT NULL)",
            name="recipes_source_check",
        ),
    )
    op.create_table(
        "plan_days",
        sa.Column("day", sa.Date(), primary_key=True),
        sa.Column("recipe", postgresql.JSONB(), nullable=False),
        sa.Column("notes", sa.Text(), nullable=False),
        *audit_columns(),
    )


def downgrade() -> None:
    op.drop_table("plan_days")
    op.drop_table("recipes")
