import pytest

COLLECTION = {"name": "c", "description": "d"}
ENVIRONMENT = {"name": "e"}
REQUEST = {"name": "r", "method": "GET", "url": "https://example.com"}

LIMITS = [
    ("/api/v1/collections/", COLLECTION, "name", 100),
    ("/api/v1/collections/", COLLECTION, "description", 500),
    ("/api/v1/environments/", ENVIRONMENT, "name", 100),
    ("/api/v1/saved-requests/", REQUEST, "name", 100),
    ("/api/v1/saved-requests/", REQUEST, "method", 10),
    ("/api/v1/saved-requests/", REQUEST, "url", 2048),
]


@pytest.mark.parametrize("path,body,field,limit", LIMITS)
def test_text_is_accepted_up_to_its_limit(client, alice, path, body, field, limit):
    longest = client.post(path, json={**body, field: "x" * limit}, headers=alice)
    assert longest.status_code == 200
    assert longest.json()[field] == "x" * limit

    too_long = client.post(path, json={**body, field: "x" * (limit + 1)}, headers=alice)
    assert too_long.status_code == 422
    assert f"at most {limit} characters" in too_long.json()["detail"][0]["msg"]


@pytest.mark.parametrize(
    "path,body,field,limit",
    [case for case in LIMITS if "collections" not in case[0]],  # these cannot be edited
)
def test_the_same_limits_apply_to_updates(client, alice, path, body, field, limit):
    created = client.post(path, json=body, headers=alice).json()
    url = f"{path}{created['id']}"
    assert client.put(url, json={field: "x" * limit}, headers=alice).status_code == 200
    assert client.put(url, json={field: "x" * (limit + 1)}, headers=alice).status_code == 422
