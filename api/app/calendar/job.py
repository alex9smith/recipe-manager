"""Copies the next week of the plan to Google Calendar. Run on a schedule with python -m app.calendar.job."""

import asyncio
import logging
import sys
import time
from functools import partial

from google.oauth2.service_account import Credentials

from app.calendar.service import CalendarService, build_events, read_credentials
from app.clock import today
from app.config import get_settings
from app.db import build_engine, build_sessionmaker
from app.logging import configure_logging
from app.plan.schemas import Plan
from app.plan.service import get_plan

logger = logging.getLogger("app.calendar.job")

# The server's log collector can miss a container that exits within about 5 seconds.
SECONDS_BEFORE_EXIT = 10

# Google's client doesn't retry a failed connection when it logs in, so the whole update is tried again.
SECONDS_BETWEEN_TRIES = (15, 45)


async def load_plan(database_url: str) -> Plan:
    engine = build_engine(database_url)
    try:
        async with build_sessionmaker(engine)() as session:
            return await get_plan(session)
    finally:
        await engine.dispose()


def update_calendar(database_url: str, credentials: Credentials, calendar_id: str) -> None:
    plan = asyncio.run(load_plan(database_url))
    if not plan:
        logger.info("There is no plan, so the calendar was left alone")
        return
    CalendarService(build_events(credentials), calendar_id).update(plan, first_day=today())


def describe(error: Exception) -> str:
    return f"{type(error).__name__}: {error}"


def run() -> None:
    settings = get_settings()
    if not settings.google_credentials_b64 or not settings.google_calendar_id:
        raise ValueError("Set GOOGLE_CREDENTIALS_B64 and GOOGLE_CALENDAR_ID")
    # Before the first try, because trying again can't fix a wrong key.
    credentials = read_credentials(settings.google_credentials_b64)
    update = partial(update_calendar, settings.database_url, credentials, settings.google_calendar_id)

    for seconds in SECONDS_BETWEEN_TRIES:
        try:
            return update()
        except Exception as error:
            logger.warning("Trying again in %d seconds, after %s", seconds, describe(error))
            time.sleep(seconds)
    update()


def main() -> int:
    configure_logging()
    try:
        run()
    except Exception as error:
        # The cause is in the message too, because the traceback is hard to read as JSON.
        logger.exception("The calendar update failed: %s", describe(error))
        return 1
    finally:
        time.sleep(SECONDS_BEFORE_EXIT)
    return 0


if __name__ == "__main__":
    sys.exit(main())
