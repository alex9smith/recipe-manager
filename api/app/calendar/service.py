import logging
from base64 import b64decode
from datetime import date, timedelta
from json import loads
from typing import Any

from google.oauth2 import service_account
from googleapiclient.discovery import build

from app.plan.schemas import Plan, PlannedDay

logger = logging.getLogger(__name__)

SCOPES = ["https://www.googleapis.com/auth/calendar.events"]
DAYS_TO_UPDATE = 7
MAX_NOTES_LENGTH = 30
RETRIES = 3


def read_credentials(credentials_b64: str) -> service_account.Credentials:
    """Reads a service account's key file, encoded as base64."""
    try:
        # Without validate, extra characters after the key are decoded too, which gives a confusing error.
        key = loads(b64decode(credentials_b64.strip(), validate=True))
    except ValueError as error:
        raise ValueError(
            f"GOOGLE_CREDENTIALS_B64 isn't a key file in base64, or has extra characters: {error}"
        ) from error
    return service_account.Credentials.from_service_account_info(key, scopes=SCOPES)


def build_events(credentials: service_account.Credentials) -> Any:
    """Google's client for the events in a calendar."""
    return build("calendar", "v3", credentials=credentials, cache_discovery=False).events()


def summarise(planned: PlannedDay) -> str:
    if name := planned.recipe.get("name"):
        return name
    if len(planned.notes) < MAX_NOTES_LENGTH:
        return planned.notes
    return planned.notes[:MAX_NOTES_LENGTH] + "..."


class CalendarService:
    def __init__(self, events: Any, calendar_id: str) -> None:
        self.events = events
        self.calendar_id = calendar_id

    def update(self, plan: Plan, first_day: date) -> None:
        """Replaces every event in the calendar with the next week of the plan."""
        existing = self._list_event_ids()
        for event_id in existing:
            self.events.delete(calendarId=self.calendar_id, eventId=event_id).execute(num_retries=RETRIES)
        logger.info("Removed %d events", len(existing))

        added = 0
        for offset in range(DAYS_TO_UPDATE):
            day = first_day + timedelta(days=offset)
            if day in plan and (title := summarise(plan[day])):
                self._add_event(day, title)
                added += 1
        logger.info("Added %d events from %s", added, first_day)

    def _list_event_ids(self) -> list[str]:
        ids = []
        token = None
        while True:
            page = self.events.list(calendarId=self.calendar_id, pageToken=token).execute(num_retries=RETRIES)
            ids.extend(event["id"] for event in page.get("items", []))
            token = page.get("nextPageToken")
            if not token:
                return ids

    def _add_event(self, day: date, title: str) -> None:
        self.events.insert(
            calendarId=self.calendar_id,
            body={
                "summary": title,
                "start": {"date": day.isoformat()},
                "end": {"date": (day + timedelta(days=1)).isoformat()},
                "reminders": {"useDefault": True},
            },
        ).execute(num_retries=RETRIES)
