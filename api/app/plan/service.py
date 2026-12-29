"""Every read and write of the plan goes through here, whatever asked for it."""

import logging
from datetime import date, timedelta

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import User
from app.clock import today
from app.plan.models import PlanDay
from app.plan.schemas import Plan, PlannedDay

logger = logging.getLogger(__name__)

VISIBLE_DAYS = 60
# Any fixed number, used only for the plan.
PLAN_LOCK = 7526


def first_visible_day() -> date:
    return today() - timedelta(days=VISIBLE_DAYS)


async def get_plan(session: AsyncSession) -> Plan:
    rows = await session.scalars(select(PlanDay).where(PlanDay.day >= first_visible_day()).order_by(PlanDay.day))
    return {row.day: PlannedDay(recipe=row.recipe, notes=row.notes) for row in rows}


async def replace_plan(session: AsyncSession, plan: Plan, user: User) -> Plan:
    """Makes the visible plan match the one given. Older days are kept as history, as clients never see them."""
    # One save at a time, so that two at once can't mix their days together.
    await session.execute(select(func.pg_advisory_xact_lock(PLAN_LOCK)))
    rows = await session.scalars(select(PlanDay).where(or_(PlanDay.day >= first_visible_day(), PlanDay.day.in_(plan))))
    existing = {row.day: row for row in rows}

    changed = []
    for day, row in existing.items():
        if day not in plan:
            await session.delete(row)
            changed.append(day)
    for day, planned in plan.items():
        row = existing.get(day)
        if row is None:
            session.add(
                PlanDay(
                    day=day,
                    recipe=planned.recipe,
                    notes=planned.notes,
                    created_by=user.email,
                    updated_by=user.email,
                )
            )
        elif row.recipe != planned.recipe or row.notes != planned.notes:
            row.recipe = planned.recipe
            row.notes = planned.notes
            row.updated_by = user.email
            row.updated_at = func.now()
        else:
            continue
        changed.append(day)

    await session.commit()
    if changed:
        days = ", ".join(day.isoformat() for day in sorted(changed))
        logger.info("%s changed the plan for %s", user.email, days)
    return plan
