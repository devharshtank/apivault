"""Limits on sign-up, login and sending requests.

Counts are kept in memory, so they reset on restart and are not shared between
server processes. That fits the single free instance this app runs on.
"""
import ipaddress
import math
import os
import threading
import time
from collections import deque

from dotenv import load_dotenv
from fastapi import HTTPException, Request

load_dotenv()

# The header in which the hosting provider's proxy puts the visitor's address.
# Leave it unset without such a proxy, because visitors could then set it freely.
CLIENT_IP_HEADER = os.getenv("CLIENT_IP_HEADER", "").strip()


class RateLimiter:
    """Allows `limit` hits per key within a sliding window of time."""

    def __init__(self, limit: int, window_seconds: int, message: str):
        self.limit = limit
        self.window_seconds = window_seconds
        self.message = message
        self._hits: dict[str, deque[float]] = {}
        self._next_cleanup = 0.0
        self._lock = threading.Lock()  # sync endpoints run in several threads

    def hit(self, key: str) -> None:
        """Count one hit, or raise 429 if the key has none left."""
        now = time.monotonic()
        with self._lock:
            self._remove_expired_keys(now)
            hits = self._hits.setdefault(key, deque())
            while hits and hits[0] <= now - self.window_seconds:
                hits.popleft()
            if len(hits) >= self.limit:
                wait = math.ceil(hits[0] + self.window_seconds - now)
                raise HTTPException(
                    status_code=429,
                    detail=f"{self.message} Try again in {describe_wait(wait)}.",
                    headers={"Retry-After": str(wait)},
                )
            hits.append(now)

    def clear(self, key: str) -> None:
        with self._lock:
            self._hits.pop(key, None)

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()

    def _remove_expired_keys(self, now: float) -> None:
        """Once per window, forget idle keys so that memory use stays bounded."""
        if now < self._next_cleanup:
            return
        self._next_cleanup = now + self.window_seconds
        oldest_allowed = now - self.window_seconds
        self._hits = {
            key: hits
            for key, hits in self._hits.items()
            if hits and hits[-1] > oldest_allowed
        }


def describe_wait(seconds: int) -> str:
    if seconds < 60:
        return f"{seconds} second{'' if seconds == 1 else 's'}"
    minutes = math.ceil(seconds / 60)
    return f"{minutes} minute{'' if minutes == 1 else 's'}"


def client_address(request: Request) -> str:
    """The visitor's IP address, used to count sign-ups."""
    address = request.client.host if request.client else "unknown"
    if CLIENT_IP_HEADER:
        address = request.headers.get(CLIENT_IP_HEADER, address).strip()
    try:
        ip = ipaddress.ip_address(address)
    except ValueError:
        return address
    if ip.version == 6:
        # One visitor usually controls a whole /64 network of IPv6 addresses.
        return str(ipaddress.ip_network((ip, 64), strict=False))
    return address


register_limiter = RateLimiter(
    limit=5, window_seconds=60 * 60, message="Too many new accounts from your network."
)
login_limiter = RateLimiter(
    limit=10, window_seconds=15 * 60, message="Too many failed logins for this email."
)
send_limiter = RateLimiter(
    limit=60, window_seconds=60, message="You are sending requests too quickly."
)
