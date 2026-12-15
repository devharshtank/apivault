"""Protection against server-side request forgery (SSRF).

APIVault sends requests to URLs chosen by users, so every connection must be
checked. Checking the URL text is not enough: a hostname can resolve to a
private address, and its DNS answer can change between a check and the
connection (DNS rebinding). So the check happens inside the network backend,
at the moment the connection is opened. The backend resolves the hostname
once, rejects it unless every resulting address is public, and then connects
to that exact address.
"""
import asyncio
import ipaddress
import socket
from urllib.parse import urlsplit

import httpcore
import httpx
from httpcore._backends.anyio import AnyIOBackend

ALLOWED_SCHEMES = ("http", "https")


class UnsafeDestinationError(Exception):
    """The request would reach an address that is not allowed."""


def is_public_ip(ip: ipaddress.IPv4Address | ipaddress.IPv6Address) -> bool:
    """True only for globally routable addresses.

    `is_global` is False for loopback, private, link-local (which includes the
    169.254.169.254 cloud metadata address), carrier-grade NAT, multicast,
    unspecified and other reserved ranges.
    """
    mapped = getattr(ip, "ipv4_mapped", None)
    if mapped is not None:
        ip = mapped
    return ip.is_global and not ip.is_multicast


def validate_url(url: str) -> None:
    """Cheap checks that run before any network activity."""
    try:
        parts = urlsplit(url)
        host = parts.hostname
        parts.port  # raises ValueError for an invalid port
    except ValueError:
        raise UnsafeDestinationError("The URL is not valid.")
    if parts.scheme.lower() not in ALLOWED_SCHEMES:
        raise UnsafeDestinationError("Only http and https URLs are allowed.")
    if not host:
        raise UnsafeDestinationError("The URL has no host.")
    if parts.username is not None or parts.password is not None:
        raise UnsafeDestinationError(
            "Credentials inside the URL are not allowed. Use a header instead."
        )
    try:
        ip = ipaddress.ip_address(host)
    except ValueError:
        return  # a hostname, checked when the connection is opened
    if not is_public_ip(ip):
        raise UnsafeDestinationError(
            "Requests to private or internal addresses are not allowed."
        )


async def resolve_public_address(host: str, port: int) -> str:
    """Resolve `host` and return one address, if all of its addresses are public."""
    loop = asyncio.get_running_loop()
    try:
        infos = await loop.getaddrinfo(
            host, port, type=socket.SOCK_STREAM
        )
    except socket.gaierror:
        raise httpcore.ConnectError(f"Could not resolve host {host!r}.")
    addresses = []
    for info in infos:
        address = info[4][0].split("%")[0]  # drop an IPv6 zone id
        if not is_public_ip(ipaddress.ip_address(address)):
            raise UnsafeDestinationError(
                "Requests to private or internal addresses are not allowed."
            )
        addresses.append(address)
    if not addresses:
        raise httpcore.ConnectError(f"Could not resolve host {host!r}.")
    return addresses[0]


class PublicOnlyBackend(AnyIOBackend):
    """Network backend that only connects to public IP addresses."""

    async def connect_tcp(
        self, host, port, timeout=None, local_address=None, socket_options=None
    ):
        address = await resolve_public_address(host, port)
        return await super().connect_tcp(
            address,
            port,
            timeout=timeout,
            local_address=local_address,
            socket_options=socket_options,
        )


class PublicOnlyTransport(httpx.AsyncHTTPTransport):
    """httpx transport that cannot reach private or internal addresses.

    httpx does not accept a custom network backend, so the connection pool it
    created is replaced with one that uses PublicOnlyBackend. TLS still
    verifies the original hostname because only the TCP address is swapped.
    """

    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        self._pool = httpcore.AsyncConnectionPool(
            ssl_context=httpx.create_ssl_context(),
            max_connections=10,
            max_keepalive_connections=0,
            network_backend=PublicOnlyBackend(),
        )
