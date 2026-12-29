from types import SimpleNamespace

import pytest
from fastapi import HTTPException
from starlette.requests import Request

from app.router import requests as requests_router
from app.services import rate_limit
from app.services.rate_limit import RateLimiter, client_address, describe_wait


@pytest.fixture()
def clock(monkeypatch):
    clock = SimpleNamespace(now=1000.0)
    monkeypatch.setattr(rate_limit.time, "monotonic", lambda: clock.now)
    return clock


def is_blocked(limiter, key):
    try:
        limiter.hit(key)
    except HTTPException as error:
        assert error.status_code == 429
        return True
    return False


def test_limit_applies_per_key_and_slides_with_time(clock):
    limiter = RateLimiter(limit=2, window_seconds=60, message="Slow down.")
    assert not is_blocked(limiter, "a")
    clock.now += 40
    assert not is_blocked(limiter, "a")
    assert is_blocked(limiter, "a")
    assert not is_blocked(limiter, "b")
    clock.now += 20  # only the first hit has expired
    assert not is_blocked(limiter, "a")
    assert is_blocked(limiter, "a")


def test_error_says_how_long_to_wait(clock):
    limiter = RateLimiter(limit=1, window_seconds=900, message="Slow down.")
    limiter.hit("a")
    clock.now += 100
    with pytest.raises(HTTPException) as error:
        limiter.hit("a")
    assert error.value.detail == "Slow down. Try again in 14 minutes."
    assert error.value.headers == {"Retry-After": "800"}


def test_idle_keys_are_forgotten(clock):
    limiter = RateLimiter(limit=1, window_seconds=60, message="")
    for number in range(100):
        limiter.hit(str(number))
    clock.now += 61
    limiter.hit("new")
    assert list(limiter._hits) == ["new"]


def test_wait_is_readable():
    assert describe_wait(1) == "1 second"
    assert describe_wait(59) == "59 seconds"
    assert describe_wait(60) == "1 minute"
    assert describe_wait(61) == "2 minutes"


def make_request(client_host, headers=None):
    return Request(
        {
            "type": "http",
            "client": (client_host, 1234),
            "headers": [
                (name.lower().encode(), value.encode())
                for name, value in (headers or {}).items()
            ],
        }
    )


def test_address_header_is_ignored_unless_configured(monkeypatch):
    request = make_request("10.0.0.1", {"CF-Connecting-IP": "203.0.113.7"})
    assert client_address(request) == "10.0.0.1"
    monkeypatch.setattr(rate_limit, "CLIENT_IP_HEADER", "CF-Connecting-IP")
    assert client_address(request) == "203.0.113.7"
    assert client_address(make_request("10.0.0.1")) == "10.0.0.1"


def test_ipv6_addresses_in_one_network_count_together():
    first = client_address(make_request("2001:db8:1:2::1"))
    assert first == client_address(make_request("2001:db8:1:2:ffff::9"))
    assert first != client_address(make_request("2001:db8:1:3::1"))


def register(client, number):
    return client.post(
        "/api/v1/auth/register",
        json={"email": f"user{number}@example.com", "password": "password123"},
    )


def test_sixth_account_from_one_address_is_refused(client):
    assert [register(client, n).status_code for n in range(5)] == [201] * 5
    # An email that is already taken creates nothing, so it is not limited.
    assert register(client, 0).status_code == 409
    response = register(client, 5)
    assert response.status_code == 429
    assert "Too many new accounts" in response.json()["detail"]


def login(client, password, email="alice@example.com"):
    return client.post(
        "/api/v1/auth/login", json={"email": email, "password": password}
    ).status_code


def test_login_is_blocked_after_ten_failures_even_with_the_right_password(client, alice):
    assert [login(client, "wrong-password") for _ in range(10)] == [401] * 10
    assert login(client, "password123") == 429
    # Another account is not affected.
    assert login(client, "wrong-password", email="bob@example.com") == 401


def test_successful_login_clears_the_count(client, alice):
    for _ in range(2):
        assert [login(client, "wrong-password") for _ in range(9)] == [401] * 9
        assert login(client, "password123") == 200


def test_logging_in_to_a_similar_email_does_not_clear_the_count(client, alice):
    client.post(
        "/api/v1/auth/register",
        json={"email": "Alice@example.com", "password": "password123"},
    )
    assert [login(client, "wrong-password") for _ in range(10)] == [401] * 10
    assert login(client, "password123", email="Alice@example.com") == 200
    assert login(client, "wrong-password") == 429


def test_sending_is_limited_per_user(client, alice, bob, monkeypatch):
    async def fake(payload):
        return {"status_code": 200, "time_ms": 1.0}

    monkeypatch.setattr(requests_router, "execute_request", fake)

    def send(headers):
        return client.post(
            "/api/v1/requests/send", json={"url": "https://example.com"}, headers=headers
        ).status_code

    assert [send(alice) for _ in range(60)] == [200] * 60
    assert send(alice) == 429
    assert send(bob) == 200
