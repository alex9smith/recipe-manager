from base64 import b64encode
from datetime import date

import pytest

from app.calendar import job
from app.calendar.service import CalendarService, read_credentials, summarise
from app.plan.schemas import PlannedDay
from tests.conftest import make_settings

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


@pytest.fixture
def failing_update(monkeypatch):
    """Makes the update fail a number of times before it works, and returns the seconds waited between tries."""
    waits = []
    settings = make_settings(google_credentials_b64="key", google_calendar_id="calendar")
    monkeypatch.setattr(job, "get_settings", lambda: settings)
    monkeypatch.setattr(job, "read_credentials", lambda key: key)
    monkeypatch.setattr(job.time, "sleep", waits.append)

    def fail(times):
        errors = [ConnectionError(f"No connection {i + 1}") for i in range(times)]

        def update(*args):
            if errors:
                raise errors.pop(0)

        monkeypatch.setattr(job, "update_calendar", update)
        return waits

    return fail


def test_a_failed_update_is_tried_again(failing_update):
    waits = failing_update(times=2)
    job.run()
    assert waits == [15, 45]


def test_gives_up_after_the_last_try(failing_update):
    failing_update(times=3)
    with pytest.raises(ConnectionError, match="No connection 3"):
        job.run()


def test_missing_settings_arent_tried_again(failing_update, monkeypatch):
    waits = failing_update(times=0)
    monkeypatch.setattr(job, "get_settings", make_settings)
    with pytest.raises(ValueError, match="GOOGLE_CALENDAR_ID"):
        job.run()
    assert waits == []


def test_a_wrong_key_isnt_tried_again(failing_update, monkeypatch):
    waits = failing_update(times=0)
    monkeypatch.setattr(job, "read_credentials", read_credentials)
    with pytest.raises(ValueError, match="GOOGLE_CREDENTIALS_B64"):
        job.run()
    assert waits == []


# "e30=" is "{}" in base64. Google's library refuses it for its missing fields, so it was decoded.
@pytest.mark.parametrize("key", ["e30=", "e30=\n", " e30="])
def test_spaces_around_the_key_are_ignored(key):
    with pytest.raises(ValueError, match="missing fields"):
        read_credentials(key)


@pytest.mark.parametrize("key", ["e30=e30=", "e30=abcdefgh", "e30=%", "[[NAME]]", b64encode(b"not JSON").decode()])
def test_a_key_that_cant_be_read_is_named_in_the_error(key):
    with pytest.raises(ValueError, match="GOOGLE_CREDENTIALS_B64 isn't a key file"):
        read_credentials(key)


def test_job_exits_with_an_error_when_it_fails(monkeypatch, caplog):
    def fail():
        raise RuntimeError("Google is down")

    monkeypatch.setattr(job, "SECONDS_BEFORE_EXIT", 0)
    monkeypatch.setattr(job, "configure_logging", lambda: None)
    monkeypatch.setattr(job, "run", fail)
    assert job.main() == 1
    assert "The calendar update failed: RuntimeError: Google is down" in caplog.messages
    monkeypatch.setattr(job, "run", lambda: None)
    assert job.main() == 0
