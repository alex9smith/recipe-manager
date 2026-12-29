"""Every read and write of the plan goes through here, whatever asked for it."""

import logging
from datetime import date, timedelta

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import User
from app.clock import today
from app.plan import live
from app.plan.models import PlanDay
from app.plan.schemas import Plan, PlanChanges, PlannedDay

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
    await _lock(session)
    visible = await session.scalars(select(PlanDay.day).where(PlanDay.day >= first_visible_day()))
    await _apply(session, {**dict.fromkeys(visible), **plan}, user)
    return plan


async def change_days(session: AsyncSession, changes: PlanChanges, user: User) -> None:
    await _lock(session)
    await _apply(session, changes, user)


async def _lock(session: AsyncSession) -> None:
    """One save at a time, so that two at once can't mix their days together."""
    await session.execute(select(func.pg_advisory_xact_lock(PLAN_LOCK)))


async def _apply(session: AsyncSession, changes: PlanChanges, user: User) -> None:
    rows = await session.scalars(select(PlanDay).where(PlanDay.day.in_(changes)))
    existing = {row.day: row for row in rows}

    changed = []
    for day, planned in changes.items():
        row = existing.get(day)
        if planned is None:
            if row is None:
                continue
            await session.delete(row)
        elif row is None:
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
        live.announce_change()
        days = ", ".join(day.isoformat() for day in sorted(changed))
        logger.info("%s changed the plan for %s", user.email, days)
