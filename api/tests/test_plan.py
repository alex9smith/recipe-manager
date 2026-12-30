import asyncio
from datetime import UTC, date, datetime, timedelta

import pytest
from sqlalchemy import select

from app import clock
from app.plan import service
from app.plan.models import PlanDay
from tests.data import RECIPE, USER

URL = "/api/v1/plan"
TODAY = date(2026, 6, 15)


@pytest.fixture(autouse=True)
def fixed_today(monkeypatch):
    monkeypatch.setattr(service, "today", lambda: TODAY)


async def stored(sessions) -> dict[date, PlanDay]:
    async with sessions() as session:
        return {row.day: row for row in await session.scalars(select(PlanDay))}


async def test_empty_plan(client):
    response = await client.get(URL)
    assert (response.status_code, response.json()) == (200, {"plan": {}})


async def test_save_then_read(client):
    plan = {
        "2026-06-15": {"recipe": RECIPE, "notes": ""},
        "2026-06-16": {"recipe": {}, "notes": "Leftovers"},
    }
    response = await client.patch(URL, json=plan)
    assert (response.status_code, response.json()) == (200, {"plan": plan})
    assert (await client.get(URL)).json() == {"plan": plan}


async def test_missing_values_become_empty(client):
    plan = {"2026-06-15": {"notes": "Out"}, "2026-06-16": {"recipe": None, "notes": None}}
    await client.patch(URL, json=plan)
    assert (await client.get(URL)).json()["plan"] == {
        "2026-06-15": {"recipe": {}, "notes": "Out"},
        "2026-06-16": {"recipe": {}, "notes": ""},
    }


async def test_plan_keeps_its_copy_of_a_changed_or_deleted_recipe(client):
    await client.post("/api/v1/recipes", json=RECIPE)
    await client.patch(URL, json={"2026-06-15": {"recipe": RECIPE, "notes": ""}})
    await client.post("/api/v1/recipes", json={**RECIPE, "name": "Changed"})
    await client.delete("/api/v1/recipes/id")
    assert (await client.get(URL)).json()["plan"]["2026-06-15"]["recipe"] == RECIPE


async def test_days_over_60_days_old_are_hidden_but_kept(client, sessions):
    last_visible, hidden = TODAY - timedelta(days=60), TODAY - timedelta(days=61)
    await client.patch(URL, json={str(last_visible): {"notes": "seen"}, str(hidden): {"notes": "old"}})
    assert list((await client.get(URL)).json()["plan"]) == [str(last_visible)]
    assert set(await stored(sessions)) == {last_visible, hidden}


async def test_only_changed_days_are_marked_as_updated(make_client, sessions):
    await make_client().patch(URL, json={"2026-06-15": {"notes": "a"}, "2026-06-16": {"notes": "b"}})
    other = make_client(dev_user_email="other@example.com")
    await other.patch(URL, json={"2026-06-15": {"notes": "a"}, "2026-06-16": {"notes": "changed"}})
    rows = await stored(sessions)
    assert rows[date(2026, 6, 15)].updated_by == USER
    assert rows[date(2026, 6, 16)].updated_by == "other@example.com"
    assert rows[date(2026, 6, 16)].created_by == USER


async def test_changing_days_leaves_the_others(client):
    await client.patch(URL, json={"2026-06-15": {"notes": "a"}, "2026-06-16": {"notes": "b"}})
    changes = {"2026-06-16": None, "2026-06-17": {"notes": "c"}, "2026-06-18": None}
    expected = {"2026-06-15": {"recipe": {}, "notes": "a"}, "2026-06-17": {"recipe": {}, "notes": "c"}}
    assert (await client.patch(URL, json=changes)).json() == {"plan": expected}
    assert (await client.get(URL)).json() == {"plan": expected}


async def test_simultaneous_changes_are_all_kept(client):
    days = [f"2026-06-{day}" for day in range(15, 25)]
    await asyncio.gather(*(client.patch(URL, json={day: {"notes": day}}) for day in days))
    assert list((await client.get(URL)).json()["plan"]) == days


async def test_simultaneous_changes_to_the_same_days_dont_mix(client):
    plans = [{f"2026-06-{day}": {"recipe": {}, "notes": str(n)} for day in range(15, 25)} for n in range(8)]
    responses = await asyncio.gather(*(client.patch(URL, json=plan) for plan in plans))
    assert {response.status_code for response in responses} == {200}
    assert (await client.get(URL)).json()["plan"] in plans


@pytest.mark.parametrize("plan", [{"someday": {"notes": ""}}, {"2026-06-15": "Soup"}, []])
async def test_bad_plan(client, plan):
    assert (await client.patch(URL, json=plan)).status_code == 422


def test_today_is_the_date_in_london(monkeypatch):
    class LateEvening(datetime):
        @classmethod
        def now(cls, tz=None):
            return datetime(2026, 6, 14, 23, 32, tzinfo=UTC).astimezone(tz)

    monkeypatch.setattr(clock, "datetime", LateEvening)
    assert clock.today() == date(2026, 6, 15)


async def test_last_had_is_the_latest_day_before_today(client):
    other = {**RECIPE, "id": "other"}
    for recipe in [RECIPE, other]:
        await client.post("/api/v1/recipes", json=recipe)
    plan = {
        "2026-01-05": {"recipe": RECIPE},
        "2026-05-25": {"recipe": RECIPE},
        "2026-06-14": {"notes": "Leftovers"},
        "2026-06-15": {"recipe": RECIPE},
        "2026-06-16": {"recipe": other},
    }
    await client.patch(URL, json=plan)
    assert (await client.get("/api/v1/recipes")).json()["last_had"] == {"id": "2026-05-25"}
    assert (await client.get("/api/v1/recipes/id")).json()["last_had"] == "2026-05-25"
    assert (await client.get("/api/v1/recipes/other")).json()["last_had"] is None
