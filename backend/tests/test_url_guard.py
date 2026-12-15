import asyncio
import ipaddress
import socket

import pytest

from app.services import url_guard
from app.services.url_guard import (
    PublicOnlyTransport,
    UnsafeDestinationError,
    is_public_ip,
    validate_url,
)


@pytest.mark.parametrize(
    "address",
    [
        "127.0.0.1",
        "10.0.0.5",
        "172.16.0.1",
        "192.168.1.1",
        "169.254.169.254",  # cloud metadata
        "100.64.0.1",  # carrier-grade NAT
        "0.0.0.0",
        "224.0.0.1",
        "::1",
        "fe80::1",
        "fc00::1",
        "::ffff:127.0.0.1",  # IPv4-mapped loopback
        "::ffff:169.254.169.254",
    ],
)
def test_non_public_addresses_are_rejected(address):
    assert not is_public_ip(ipaddress.ip_address(address))


@pytest.mark.parametrize("address", ["8.8.8.8", "1.1.1.1", "2606:4700:4700::1111"])
def test_public_addresses_are_allowed(address):
    assert is_public_ip(ipaddress.ip_address(address))


@pytest.mark.parametrize(
    "url",
    [
        "ftp://example.com/file",
        "file:///etc/passwd",
        "gopher://example.com",
        "javascript:alert(1)",
        "http://",
        "http://127.0.0.1/",
        "http://127.0.0.1:8000/admin",
        "http://[::1]/",
        "http://[::ffff:127.0.0.1]/",
        "http://169.254.169.254/latest/meta-data/",
        "http://10.1.2.3/",
        "http://user:pass@example.com/",
        "http://example.com:notaport/",
    ],
)
def test_validate_url_rejects_unsafe_urls(url):
    with pytest.raises(UnsafeDestinationError):
        validate_url(url)


@pytest.mark.parametrize(
    "url", ["https://example.com/path?q=1", "http://8.8.8.8/", "HTTPS://Example.com"]
)
def test_validate_url_accepts_public_urls(url):
    validate_url(url)


def fake_resolver(addresses):
    async def getaddrinfo(self, host, port, **kwargs):
        return [
            (socket.AF_INET6 if ":" in a else socket.AF_INET, socket.SOCK_STREAM, 6, "", (a, port))
            for a in addresses
        ]

    return getaddrinfo


def run_resolve(monkeypatch, addresses):
    monkeypatch.setattr(
        asyncio.BaseEventLoop,
        "getaddrinfo",
        fake_resolver(addresses),
    )
    return asyncio.run(url_guard.resolve_public_address("example.test", 443))


def test_hostname_resolving_to_private_address_is_blocked(monkeypatch):
    with pytest.raises(UnsafeDestinationError):
        run_resolve(monkeypatch, ["10.0.0.7"])


def test_hostname_with_any_private_address_is_blocked(monkeypatch):
    # One public and one private answer: still blocked, so it cannot be used to sneak through.
    with pytest.raises(UnsafeDestinationError):
        run_resolve(monkeypatch, ["93.184.216.34", "127.0.0.1"])


def test_hostname_resolving_to_public_address_is_allowed(monkeypatch):
    assert run_resolve(monkeypatch, ["93.184.216.34"]) == "93.184.216.34"


def test_transport_blocks_localhost_at_connection_time():
    """End to end: the real transport refuses to connect to loopback."""
    import httpx

    async def go():
        async with httpx.AsyncClient(transport=PublicOnlyTransport()) as client:
            await client.get("http://localhost:9/")

    with pytest.raises(UnsafeDestinationError):
        asyncio.run(go())
