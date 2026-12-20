import pytest

from app.router import requests as requests_router

PROTECTED = [
    ("get", "/api/v1/auth/me"),
    ("post", "/api/v1/requests/send"),
    ("get", "/api/v1/collections/"),
    ("post", "/api/v1/collections/"),
    ("get", "/api/v1/saved-requests/"),
    ("post", "/api/v1/saved-requests/"),
    ("get", "/api/v1/environments/"),
    ("post", "/api/v1/environments/"),
    ("get", "/api/v1/history/"),
    ("delete", "/api/v1/history/"),
]


@pytest.mark.parametrize("method,path", PROTECTED)
def test_endpoints_require_a_token(client, method, path):
    assert client.request(method.upper(), path, json={}).status_code == 401


def test_invalid_token_is_rejected(client):
    response = client.get("/api/v1/auth/me", headers={"Authorization": "Bearer nonsense"})
    assert response.status_code == 401


def test_register_login_and_me(client):
    body = {"email": "new@example.com", "password": "password123"}
    assert client.post("/api/v1/auth/register", json=body).status_code == 201
    assert client.post("/api/v1/auth/register", json=body).status_code == 409
    assert client.post(
        "/api/v1/auth/login", json={**body, "password": "wrong-password"}
    ).status_code == 401
    token = client.post("/api/v1/auth/login", json=body).json()["access_token"]
    me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.json()["email"] == "new@example.com"


def test_short_password_is_rejected(client):
    response = client.post(
        "/api/v1/auth/register", json={"email": "a@example.com", "password": "short"}
    )
    assert response.status_code == 422


def test_register_response_hides_password(client):
    response = client.post(
        "/api/v1/auth/register",
        json={"email": "a@example.com", "password": "password123"},
    )
    assert "password" not in response.text


def test_collection_is_private_to_its_owner(client, alice, bob):
    created = client.post("/api/v1/collections/", json={"name": "Mine"}, headers=alice).json()
    url = f"/api/v1/collections/{created['id']}"
    assert client.get(url, headers=alice).status_code == 200
    assert client.get(url, headers=bob).status_code == 404
    assert client.get(url + "/requests", headers=bob).status_code == 404
    assert client.delete(url, headers=bob).status_code == 404
    assert client.get("/api/v1/collections/", headers=bob).json() == []
    assert client.get(url, headers=alice).status_code == 200  # still there


def test_saved_request_is_private_to_its_owner(client, alice, bob):
    saved = client.post(
        "/api/v1/saved-requests/",
        json={"name": "r", "method": "GET", "url": "https://example.com"},
        headers=alice,
    ).json()
    url = f"/api/v1/saved-requests/{saved['id']}"
    assert client.get(url, headers=alice).status_code == 200
    assert client.get(url, headers=bob).status_code == 404
    assert client.put(url, json={"name": "hijacked"}, headers=bob).status_code == 404
    assert client.delete(url, headers=bob).status_code == 404
    assert client.get("/api/v1/saved-requests/", headers=bob).json() == []
    assert client.get(url, headers=alice).json()["name"] == "r"


def test_cannot_save_request_into_another_users_collection(client, alice, bob):
    collection = client.post("/api/v1/collections/", json={"name": "Mine"}, headers=alice).json()
    response = client.post(
        "/api/v1/saved-requests/",
        json={"name": "r", "method": "GET", "url": "https://example.com", "collection_id": collection["id"]},
        headers=bob,
    )
    assert response.status_code == 404


def test_cannot_move_request_into_another_users_collection(client, alice, bob):
    collection = client.post("/api/v1/collections/", json={"name": "Mine"}, headers=alice).json()
    saved = client.post(
        "/api/v1/saved-requests/",
        json={"name": "r", "method": "GET", "url": "https://example.com"},
        headers=bob,
    ).json()
    response = client.put(
        f"/api/v1/saved-requests/{saved['id']}",
        json={"collection_id": collection["id"]},
        headers=bob,
    )
    assert response.status_code == 404


def test_environment_is_private_to_its_owner(client, alice, bob):
    env = client.post(
        "/api/v1/environments/", json={"name": "dev", "variables": {"token": "s3cret"}}, headers=alice
    ).json()
    url = f"/api/v1/environments/{env['id']}"
    assert client.get(url, headers=bob).status_code == 404
    assert client.put(url, json={"name": "x"}, headers=bob).status_code == 404
    assert client.delete(url, headers=bob).status_code == 404
    assert client.get("/api/v1/environments/", headers=bob).json() == []
    assert client.get(url, headers=alice).json()["variables"] == {"token": "s3cret"}


def test_cannot_send_with_another_users_environment(client, alice, bob, monkeypatch):
    env = client.post(
        "/api/v1/environments/", json={"name": "dev", "variables": {"token": "s3cret"}}, headers=alice
    ).json()

    async def must_not_run(payload):
        raise AssertionError("request should not be sent")

    monkeypatch.setattr(requests_router, "execute_request", must_not_run)
    response = client.post(
        "/api/v1/requests/send",
        json={"url": "https://example.com/{{token}}", "environment_id": env["id"]},
        headers=bob,
    )
    assert response.status_code == 404


def stub_runner(monkeypatch):
    sent = {}

    async def fake(payload):
        sent["payload"] = payload
        return {"status_code": 200, "time_ms": 1.0}

    monkeypatch.setattr(requests_router, "execute_request", fake)
    return sent


def test_variables_are_substituted_in_url_headers_params_and_body(client, alice, monkeypatch):
    sent = stub_runner(monkeypatch)
    env = client.post(
        "/api/v1/environments/",
        json={"name": "dev", "variables": {"host": "https://api.example.com", "token": "abc", "id": "7"}},
        headers=alice,
    ).json()
    client.post(
        "/api/v1/requests/send",
        json={
            "method": "POST",
            "url": "{{host}}/items",
            "environment_id": env["id"],
            "headers": {"Authorization": "Bearer {{token}}"},
            "params": {"id": "{{id}}"},
            "body": {"user": "{{id}}", "nested": {"list": ["{{token}}", 1]}},
        },
        headers=alice,
    )
    payload = sent["payload"]
    assert payload.url == "https://api.example.com/items"
    assert payload.headers == {"Authorization": "Bearer abc"}
    assert payload.params == {"id": "7"}
    assert payload.body == {"user": "7", "nested": {"list": ["abc", 1]}}


@pytest.mark.parametrize(
    "mode,body,expected",
    [("text", "hello {{name}}", "hello Ada"), ("form", {"n": "{{name}}"}, {"n": "Ada"})],
)
def test_variables_are_substituted_in_text_and_form_bodies(client, alice, monkeypatch, mode, body, expected):
    sent = stub_runner(monkeypatch)
    env = client.post(
        "/api/v1/environments/", json={"name": "dev", "variables": {"name": "Ada"}}, headers=alice
    ).json()
    client.post(
        "/api/v1/requests/send",
        json={"method": "POST", "url": "https://example.com", "environment_id": env["id"], "body_mode": mode, "body": body},
        headers=alice,
    )
    assert sent["payload"].body == expected


def test_history_stores_placeholders_and_hides_secrets(client, alice, monkeypatch):
    stub_runner(monkeypatch)
    env = client.post(
        "/api/v1/environments/", json={"name": "dev", "variables": {"token": "s3cret-value"}}, headers=alice
    ).json()
    client.post(
        "/api/v1/requests/send",
        json={"url": "https://example.com/a?token={{token}}&api_key=hunter2&page=1", "environment_id": env["id"]},
        headers=alice,
    )
    history = client.get("/api/v1/history/", headers=alice)
    assert "s3cret-value" not in history.text
    assert "hunter2" not in history.text
    assert "page=1" in history.text


def test_history_is_private_and_clearing_only_affects_the_caller(client, alice, bob, monkeypatch):
    stub_runner(monkeypatch)
    for headers in (alice, bob):
        client.post("/api/v1/requests/send", json={"url": "https://example.com"}, headers=headers)
    assert len(client.get("/api/v1/history/", headers=alice).json()) == 1
    client.delete("/api/v1/history/", headers=alice)
    assert client.get("/api/v1/history/", headers=alice).json() == []
    assert len(client.get("/api/v1/history/", headers=bob).json()) == 1


def test_send_to_internal_address_is_refused_with_400(client, alice):
    response = client.post(
        "/api/v1/requests/send",
        json={"url": "http://169.254.169.254/latest/meta-data/"},
        headers=alice,
    )
    assert response.status_code == 400
    assert "private or internal" in response.json()["detail"]


def test_send_to_localhost_hostname_is_refused_with_400(client, alice):
    response = client.post(
        "/api/v1/requests/send", json={"url": "http://localhost:8000/health"}, headers=alice
    )
    assert response.status_code == 400
