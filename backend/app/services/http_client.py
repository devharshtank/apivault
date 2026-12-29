import asyncio
import json
import time
from urllib.parse import urljoin

import httpx
from fastapi import HTTPException

from app.schemas.request import APIRequest
from app.services.url_guard import (
    PublicOnlyTransport,
    UnsafeDestinationError,
    validate_url,
)

MAX_RESPONSE_BYTES = 5 * 1024 * 1024
MAX_REQUEST_BODY_BYTES = 1024 * 1024
MAX_REDIRECTS = 5
TOTAL_TIMEOUT_SECONDS = 30
TIMEOUT = httpx.Timeout(connect=5.0, read=15.0, write=10.0, pool=5.0)
REDIRECT_CODES = (301, 302, 303, 307, 308)
# The only user headers still sent when a redirect leaves the original server.
# Any other header may carry a key, whatever its name is.
HEADERS_SAFE_FOR_OTHER_SERVERS = (
    "accept",
    "accept-encoding",
    "accept-language",
    "content-type",
    "user-agent",
)


def build_body_kwargs(api_request: APIRequest, headers: dict) -> dict:
    """Translate the request body into httpx arguments. Adds a Content-Type for text."""
    if api_request.body is None:
        return {}
    if api_request.body_mode == "json":
        kwargs = {"json": api_request.body}
        size = len(json.dumps(api_request.body).encode("utf-8"))
    elif api_request.body_mode == "form":
        kwargs = {"data": api_request.body}
        size = sum(
            len(k.encode("utf-8")) + len(v.encode("utf-8"))
            for k, v in api_request.body.items()
        )
    else:
        content = api_request.body.encode("utf-8")
        kwargs = {"content": content}
        size = len(content)
        if not any(k.lower() == "content-type" for k in headers):
            headers["Content-Type"] = "text/plain; charset=utf-8"
    if size > MAX_REQUEST_BODY_BYTES:
        raise HTTPException(
            status_code=413,
            detail="The request body is larger than 1 MB.",
        )
    return kwargs


def is_same_server(current: httpx.URL, target: httpx.URL) -> bool:
    """True when headers meant for `current` may also be sent to `target`.

    The port is None when it is the default for the scheme.
    """
    if current.host != target.host:
        return False
    if (current.scheme, target.scheme) == ("http", "https"):
        # The usual upgrade to HTTPS, which is only safer than the first request.
        return current.port is None and target.port is None
    return current.scheme == target.scheme and current.port == target.port


async def read_limited(response: httpx.Response) -> bytes:
    """Read the response body, stopping once it exceeds the size limit."""
    chunks = []
    total = 0
    async for chunk in response.aiter_bytes():
        total += len(chunk)
        if total > MAX_RESPONSE_BYTES:
            raise HTTPException(
                status_code=413,
                detail="The response is larger than 5 MB.",
            )
        chunks.append(chunk)
    return b"".join(chunks)


async def send_with_redirects(client: httpx.AsyncClient, api_request: APIRequest):
    """Send the request and follow redirects by hand, checking every hop.

    Returns (response, body_bytes). Redirects are followed manually so each
    target URL is validated, and so the method and body change correctly.
    """
    method = api_request.method
    url = api_request.url
    params = api_request.params
    headers = dict(api_request.headers)
    body_kwargs = build_body_kwargs(api_request, headers)

    for _ in range(MAX_REDIRECTS + 1):
        validate_url(url)
        request = client.build_request(
            method, url, headers=headers, params=params, **body_kwargs
        )
        response = await client.send(request, stream=True)
        try:
            location = response.headers.get("location")
            if response.status_code not in REDIRECT_CODES or not location:
                return response, await read_limited(response)
        finally:
            await response.aclose()

        url = urljoin(str(request.url), location)
        params = {}  # the redirect target already carries its own query string
        if not is_same_server(request.url, httpx.URL(url)):
            headers = {
                k: v
                for k, v in headers.items()
                if k.lower() in HEADERS_SAFE_FOR_OTHER_SERVERS
            }
        if response.status_code == 303 or (
            response.status_code in (301, 302) and method == "POST"
        ):
            method = "GET"
            body_kwargs = {}
            headers = {
                k: v
                for k, v in headers.items()
                if k.lower() not in ("content-type", "content-length")
            }
    raise HTTPException(
        status_code=502,
        detail=f"Too many redirects (more than {MAX_REDIRECTS}).",
    )


async def execute_request(
    api_request: APIRequest,
    transport: httpx.AsyncBaseTransport | None = None,
):
    """Run the request. `transport` is only replaced in tests."""
    start_time = time.perf_counter()
    try:
        async with httpx.AsyncClient(
            transport=transport or PublicOnlyTransport(),
            timeout=TIMEOUT,
            follow_redirects=False,
            trust_env=False,  # ignore proxy variables, which would bypass the guard
        ) as client:
            async with asyncio.timeout(TOTAL_TIMEOUT_SECONDS):
                response, content = await send_with_redirects(
                    client, api_request
                )
        elapsed_time = round(
            (time.perf_counter() - start_time) * 1000, 2
        )
        text = content.decode(response.encoding or "utf-8", errors="replace")
        try:
            response_body = json.loads(text)
            formatted_body = json.dumps(
                response_body,
                indent=2,
                ensure_ascii=False
            )
            body_type = "json"
        except ValueError:
            response_body = text
            formatted_body = text
            body_type = "text"
        return {
            "status_code": response.status_code,
            "status_text": response.reason_phrase,
            "success": response.is_success,
            "time_ms": elapsed_time,
            "size_bytes": len(content),
            "body_type": body_type,
            "headers": dict(response.headers),
            "body": response_body,
            "formatted_body": formatted_body
        }
    except UnsafeDestinationError as error:
        raise HTTPException(status_code=400, detail=str(error))
    except (httpx.TimeoutException, TimeoutError):
        raise HTTPException(
            status_code=504,
            detail="The API request timed out."
        )
    except (httpx.RequestError, httpx.InvalidURL):
        raise HTTPException(
            status_code=502,
            detail="Could not connect to the target API."
        )
