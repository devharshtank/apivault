import json

import pytest
from cryptography.fernet import Fernet
from sqlalchemy import text

from app.database import engine
from app.services import encryption
from app.services.encrypt_existing import encrypt_existing_rows

SAVED = {
    "name": "r",
    "method": "POST",
    "url": "https://example.com",
    "headers": {"X-API-Key": "header-secret"},
    "params": {"key": "param-secret"},
    "body": {"password": "body-secret"},
}


def stored(sql):
    with engine.connect() as connection:
        return connection.execute(text(sql)).one()


def test_environment_values_are_encrypted_in_the_database(client, alice):
    env = client.post(
        "/api/v1/environments/",
        json={"name": "dev", "variables": {"token": "s3cret-value"}},
        headers=alice,
    ).json()
    assert env["variables"] == {"token": "s3cret-value"}
    raw = str(stored("SELECT variables FROM environment")[0])
    assert "enc:v1:" in raw
    assert "s3cret-value" not in raw
    assert "token" not in raw

    url = f"/api/v1/environments/{env['id']}"
    client.put(url, json={"variables": {"token": "changed-value"}}, headers=alice)
    assert "changed-value" not in str(stored("SELECT variables FROM environment")[0])
    assert client.get(url, headers=alice).json()["variables"] == {"token": "changed-value"}


def test_saved_request_secrets_are_encrypted_in_the_database(client, alice):
    saved = client.post("/api/v1/saved-requests/", json=SAVED, headers=alice).json()
    row = stored("SELECT headers, params, body FROM saved_requests")
    assert all(value.startswith("enc:v1:") for value in row)
    assert "secret" not in "".join(row)

    loaded = client.get(f"/api/v1/saved-requests/{saved['id']}", headers=alice).json()
    for field in ("headers", "params", "body"):
        assert loaded[field] == SAVED[field]


def test_request_without_a_body_stores_no_body(client, alice):
    client.post(
        "/api/v1/saved-requests/", json={**SAVED, "body": None}, headers=alice
    )
    assert stored("SELECT body FROM saved_requests")[0] is None


def test_rows_saved_before_encryption_are_read_and_then_encrypted(client, alice):
    env = client.post(
        "/api/v1/environments/", json={"name": "old", "variables": {}}, headers=alice
    ).json()
    saved = client.post("/api/v1/saved-requests/", json=SAVED, headers=alice).json()
    with engine.begin() as connection:
        connection.execute(
            text("UPDATE environment SET variables = :v"),
            {"v": json.dumps({"token": "old-secret"})},
        )
        connection.execute(
            text("UPDATE saved_requests SET headers = :h, body = NULL"),
            {"h": json.dumps({"X-API-Key": "old-secret"})},
        )

    def read():
        variables = client.get(f"/api/v1/environments/{env['id']}", headers=alice).json()["variables"]
        request = client.get(f"/api/v1/saved-requests/{saved['id']}", headers=alice).json()
        return variables, request["headers"], request["params"], request["body"]

    expected = ({"token": "old-secret"}, {"X-API-Key": "old-secret"}, SAVED["params"], None)
    assert read() == expected

    encrypt_existing_rows()
    first = tuple(stored("SELECT headers, params, body FROM saved_requests"))
    assert "old-secret" not in str(stored("SELECT variables FROM environment")[0])
    assert first[0].startswith("enc:v1:") and first[2] is None
    assert read() == expected

    encrypt_existing_rows()  # a second run changes nothing
    assert tuple(stored("SELECT headers, params, body FROM saved_requests")) == first


def test_a_different_key_cannot_decrypt(monkeypatch):
    value = encryption.encrypt("secret")
    monkeypatch.setattr(encryption, "_fernet", Fernet(Fernet.generate_key()))
    with pytest.raises(RuntimeError, match="ENCRYPTION_KEY"):
        encryption.decrypt(value)
