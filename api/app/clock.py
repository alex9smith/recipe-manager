from datetime import date, datetime
from zoneinfo import ZoneInfo

HOUSEHOLD_TIMEZONE = ZoneInfo("Europe/London")


def today() -> date:
    """The household's date, whatever timezone the container runs in."""
    return datetime.now(HOUSEHOLD_TIMEZONE).date()
