import pytest
from starlette.testclient import TestClient, WebSocketDenialResponse

from app.main import create_app
from app.plan import live
from tests.conftest import make_settings
from tests.data import USER

PLAN = "/api/v1/plan"
LIVE = "/api/v1/plan/live"
DAY = "2999-01-01"


@pytest.fixture
def open_app(sessions):
    # The other tests' client can't open websockets.
    def make(**values) -> TestClient:
        return TestClient(create_app(make_settings(**{"dev_user_email": USER, **values})))

    return make


def test_everyone_gets_the_plan_and_each_change(open_app):
    with open_app() as client, client.websocket_connect(LIVE) as one, client.websocket_connect(LIVE) as two:
        for socket in (one, two):
            assert socket.receive_json() == {"plan": {}}
        for method, body, expected in [
            ("PATCH", {DAY: {"notes": "a"}}, {DAY: {"recipe": {}, "notes": "a"}}),
            ("POST", {DAY: {"notes": "b"}}, {DAY: {"recipe": {}, "notes": "b"}}),
            ("PATCH", {DAY: None}, {}),
        ]:
            assert client.request(method, PLAN, json=body).status_code == 200
            for socket in (one, two):
                assert socket.receive_json() == {"plan": expected}


def test_a_save_that_changes_nothing_isnt_sent(open_app):
    with open_app() as client, client.websocket_connect(LIVE) as socket:
        socket.receive_json()
        client.patch(PLAN, json={DAY: None})
        client.patch(PLAN, json={DAY: {"notes": "a"}})
        assert socket.receive_json()["plan"][DAY]["notes"] == "a"


def test_closed_connections_are_forgotten(open_app):
    with open_app() as client:
        with client.websocket_connect(LIVE) as socket:
            socket.receive_json()
            assert len(live._watchers) == 1
        client.get(PLAN)
        assert not live._watchers


def test_needs_a_token(open_app):
    client = open_app(dev_user_email=None, access_team_domain="team.cloudflareaccess.com", access_aud="audience")
    with client, pytest.raises(WebSocketDenialResponse) as refused, client.websocket_connect(LIVE):
        pass
    assert refused.value.status_code == 401


@pytest.mark.parametrize(
    ("origin", "allowed"),
    [("http://testserver", True), ("http://localhost:3000", True), ("https://evil.example", False), ("null", False)],
)
def test_other_websites_cant_connect(open_app, origin, allowed):
    with open_app(cors_origins="http://localhost:3000") as client:
        if allowed:
            with client.websocket_connect(LIVE, headers={"Origin": origin}) as socket:
                assert socket.receive_json() == {"plan": {}}
        else:
            with pytest.raises(WebSocketDenialResponse) as refused:
                with client.websocket_connect(LIVE, headers={"Origin": origin}):
                    pass
            assert refused.value.status_code == 403
