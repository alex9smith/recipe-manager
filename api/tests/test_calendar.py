from datetime import date

import pytest

from app.calendar import job
from app.calendar.service import CalendarService, summarise
from app.plan.schemas import PlannedDay

FIRST_DAY = date(2026, 12, 29)


class Request:
    def __init__(self, action):
        self.action = action

    def execute(self, num_retries=0):
        return self.action()


class FakeEvents:
    """The parts of Google's client that the service uses, with two events on each page."""

    def __init__(self, ids):
        self.ids = list(ids)
        self.added = []

    def list(self, calendarId, pageToken=None):
        start = int(pageToken or 0)
        page = {"items": [{"id": i} for i in self.ids[start : start + 2]]}
        if start + 2 < len(self.ids):
            page["nextPageToken"] = str(start + 2)
        return Request(lambda: page)

    def delete(self, calendarId, eventId):
        return Request(lambda: self.ids.remove(eventId))

    def insert(self, calendarId, body):
        return Request(lambda: self.added.append((body["start"]["date"], body["end"]["date"], body["summary"])))


def test_replaces_every_event_with_the_next_week():
    events = FakeEvents(["a", "b", "c", "d", "e"])
    plan = {
        date(2026, 12, 28): PlannedDay(notes="Yesterday"),
        date(2026, 12, 29): PlannedDay(recipe={"name": "Soup"}, notes="ignored"),
        date(2026, 12, 30): PlannedDay(),
        date(2026, 12, 31): PlannedDay(notes="Out"),
        date(2027, 1, 4): PlannedDay(recipe={"name": "Last"}),
        date(2027, 1, 5): PlannedDay(recipe={"name": "Too late"}),
    }
    CalendarService(events, "calendar").update(plan, FIRST_DAY)
    assert events.ids == []
    assert events.added == [
        ("2026-12-29", "2026-12-30", "Soup"),
        ("2026-12-31", "2027-01-01", "Out"),
        ("2027-01-04", "2027-01-05", "Last"),
    ]


@pytest.mark.parametrize(
    ("notes", "title"), [("x" * 29, "x" * 29), ("x" * 30, "x" * 30 + "..."), ("x" * 40, "x" * 30 + "...")]
)
def test_long_notes_are_cut(notes, title):
    assert summarise(PlannedDay(notes=notes)) == title


def test_long_recipe_names_arent_cut():
    assert summarise(PlannedDay(recipe={"name": "x" * 40})) == "x" * 40


def test_job_exits_with_an_error_when_it_fails(monkeypatch):
    def fail():
        raise RuntimeError("Google is down")

    monkeypatch.setattr(job, "SECONDS_BEFORE_EXIT", 0)
    monkeypatch.setattr(job, "configure_logging", lambda: None)
    monkeypatch.setattr(job, "run", fail)
    assert job.main() == 1
    monkeypatch.setattr(job, "run", lambda: None)
    assert job.main() == 0
