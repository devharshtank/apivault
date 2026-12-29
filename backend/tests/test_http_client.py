import asyncio
import json

import httpx
import pytest
from fastapi import HTTPException

from app.schemas.request import APIRequest
from app.services import http_client
from app.services.http_client import execute_request


def run(request: APIRequest, handler):
    return asyncio.run(
        execute_request(request, transport=httpx.MockTransport(handler))
    )


def make(**kwargs):
    kwargs.setdefault("url", "https://api.example.com/items")
    return APIRequest(**kwargs)


def test_get_returns_formatted_json():
    result = run(make(), lambda r: httpx.Response(200, json={"a": 1}))
    assert result["status_code"] == 200
    assert result["success"] is True
    assert result["body"] == {"a": 1}
    assert result["body_type"] == "json"
    assert result["formatted_body"] == json.dumps({"a": 1}, indent=2)
    assert result["time_ms"] >= 0


def test_text_response_is_returned_as_text():
    result = run(make(), lambda r: httpx.Response(200, text="hello"))
    assert result["body_type"] == "text"
    assert result["body"] == "hello"
    assert result["size_bytes"] == 5


@pytest.mark.parametrize("method", ["GET", "POST", "PUT", "PATCH", "DELETE"])
def test_all_methods_are_sent(method):
    seen = {}

    def handler(request):
        seen["method"] = request.method
        return httpx.Response(204)

    run(make(method=method), handler)
    assert seen["method"] == method


def test_params_and_headers_are_sent():
    seen = {}

    def handler(request):
        seen["url"] = str(request.url)
        seen["x"] = request.headers["x-test"]
        return httpx.Response(200)

    run(make(params={"q": "1"}, headers={"X-Test": "yes"}), handler)
    assert seen == {"url": "https://api.example.com/items?q=1", "x": "yes"}


def test_json_body():
    seen = {}

    def handler(request):
        seen["body"] = json.loads(request.content)
        seen["type"] = request.headers["content-type"]
        return httpx.Response(200)

    run(make(method="POST", body={"name": "x"}), handler)
    assert seen["body"] == {"name": "x"}
    assert seen["type"] == "application/json"


def test_form_body():
    seen = {}

    def handler(request):
        seen["body"] = request.content.decode()
        seen["type"] = request.headers["content-type"]
        return httpx.Response(200)

    run(make(method="POST", body_mode="form", body={"a": "1", "b": "2"}), handler)
    assert seen["body"] == "a=1&b=2"
    assert seen["type"] == "application/x-www-form-urlencoded"


def test_text_body_gets_default_content_type_but_keeps_custom_one():
    seen = []

    def handler(request):
        seen.append((request.content, request.headers["content-type"]))
        return httpx.Response(200)

    run(make(method="POST", body_mode="text", body="raw"), handler)
    run(
        make(method="POST", body_mode="text", body="<a/>", headers={"content-type": "application/xml"}),
        handler,
    )
    assert seen[0] == (b"raw", "text/plain; charset=utf-8")
    assert seen[1] == (b"<a/>", "application/xml")


def test_request_body_over_limit_is_rejected(monkeypatch):
    monkeypatch.setattr(http_client, "MAX_REQUEST_BODY_BYTES", 10)
    with pytest.raises(HTTPException) as error:
        run(make(method="POST", body_mode="text", body="x" * 11), lambda r: httpx.Response(200))
    assert error.value.status_code == 413


def test_response_over_limit_is_rejected(monkeypatch):
    monkeypatch.setattr(http_client, "MAX_RESPONSE_BYTES", 100)
    with pytest.raises(HTTPException) as error:
        run(make(), lambda r: httpx.Response(200, content=b"x" * 101))
    assert error.value.status_code == 413


def test_response_at_limit_is_allowed(monkeypatch):
    monkeypatch.setattr(http_client, "MAX_RESPONSE_BYTES", 100)
    result = run(make(), lambda r: httpx.Response(200, content=b"x" * 100))
    assert result["size_bytes"] == 100


def test_error_status_is_returned_not_raised():
    result = run(make(), lambda r: httpx.Response(404, json={"error": "nope"}))
    assert result["status_code"] == 404
    assert result["success"] is False


def test_timeout_returns_504():
    def handler(request):
        raise httpx.ReadTimeout("slow", request=request)

    with pytest.raises(HTTPException) as error:
        run(make(), handler)
    assert error.value.status_code == 504


def test_connection_error_returns_502():
    def handler(request):
        raise httpx.ConnectError("refused", request=request)

    with pytest.raises(HTTPException) as error:
        run(make(), handler)
    assert error.value.status_code == 502


@pytest.mark.parametrize(
    "url",
    ["ftp://example.com/", "http://127.0.0.1/", "http://169.254.169.254/", "not a url"],
)
def test_unsafe_or_invalid_urls_return_400(url):
    with pytest.raises(HTTPException) as error:
        run(make(url=url), lambda r: httpx.Response(200))
    assert error.value.status_code == 400


def test_redirect_is_followed():
    def handler(request):
        if request.url.path == "/old":
            return httpx.Response(302, headers={"location": "/new"})
        return httpx.Response(200, text="arrived")

    result = run(make(url="https://api.example.com/old"), handler)
    assert result["body"] == "arrived"


def test_redirect_to_private_address_is_blocked():
    def handler(request):
        return httpx.Response(302, headers={"location": "http://169.254.169.254/latest/meta-data/"})

    with pytest.raises(HTTPException) as error:
        run(make(), handler)
    assert error.value.status_code == 400


def test_redirect_to_non_http_scheme_is_blocked():
    def handler(request):
        return httpx.Response(302, headers={"location": "file:///etc/passwd"})

    with pytest.raises(HTTPException) as error:
        run(make(), handler)
    assert error.value.status_code == 400


def test_redirect_loop_stops():
    def handler(request):
        return httpx.Response(302, headers={"location": "/again"})

    with pytest.raises(HTTPException) as error:
        run(make(), handler)
    assert error.value.status_code == 502


def test_authorization_is_not_forwarded_to_another_host():
    seen = []

    def handler(request):
        seen.append((request.url.host, request.headers.get("authorization")))
        if request.url.host == "api.example.com":
            return httpx.Response(302, headers={"location": "https://other.example.org/x"})
        return httpx.Response(200)

    run(make(headers={"Authorization": "Bearer secret"}), handler)
    assert seen == [("api.example.com", "Bearer secret"), ("other.example.org", None)]


def test_authorization_is_kept_on_same_host_redirect():
    seen = []

    def handler(request):
        seen.append(request.headers.get("authorization"))
        if request.url.path == "/a":
            return httpx.Response(302, headers={"location": "/b"})
        return httpx.Response(200)

    run(make(url="https://api.example.com/a", headers={"Authorization": "Bearer secret"}), handler)
    assert seen == ["Bearer secret", "Bearer secret"]


SECRET_HEADERS = {
    "Authorization": "Bearer secret",
    "Cookie": "session=secret",
    "X-API-Key": "secret",
    "X-Custom": "secret",
}


@pytest.mark.parametrize(
    "start,target,kept",
    [
        ("https://api.example.com/a", "https://other.example.org/b", False),
        ("https://api.example.com/a", "http://api.example.com/b", False),
        ("https://api.example.com/a", "https://api.example.com:8443/b", False),
        ("http://api.example.com:8080/a", "https://api.example.com/b", False),
        ("https://api.example.com/a", "https://api.example.com:443/b", True),
        ("http://api.example.com/a", "https://api.example.com/b", True),
    ],
)
def test_secret_headers_only_follow_redirects_to_the_same_server(start, target, kept):
    seen = []

    def handler(request):
        seen.append(request.headers)
        if len(seen) == 1:
            return httpx.Response(302, headers={"location": target})
        return httpx.Response(200)

    run(make(url=start, headers={**SECRET_HEADERS, "Accept": "text/csv"}), handler)
    for name, value in SECRET_HEADERS.items():
        assert seen[0][name] == value
        assert seen[1].get(name) == (value if kept else None)
    assert seen[1]["accept"] == "text/csv"


def test_dropped_headers_do_not_return_when_a_redirect_comes_back():
    seen = []

    def handler(request):
        seen.append((request.url.host, request.headers.get("x-api-key")))
        if len(seen) == 1:
            return httpx.Response(302, headers={"location": "https://other.example.org/x"})
        if len(seen) == 2:
            return httpx.Response(302, headers={"location": "https://api.example.com/y"})
        return httpx.Response(200)

    run(make(headers={"X-API-Key": "secret"}), handler)
    assert seen == [
        ("api.example.com", "secret"),
        ("other.example.org", None),
        ("api.example.com", None),
    ]


def test_303_changes_post_to_get_and_drops_body():
    seen = []

    def handler(request):
        seen.append((request.method, request.content))
        if len(seen) == 1:
            return httpx.Response(303, headers={"location": "/done"})
        return httpx.Response(200)

    run(make(method="POST", body={"a": 1}), handler)
    assert seen[0][0] == "POST" and seen[0][1]
    assert seen[1] == ("GET", b"")
