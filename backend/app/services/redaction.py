"""Keep secrets out of stored history and logs."""
import re
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

REDACTED = "[redacted]"

SENSITIVE_NAME = re.compile(
    r"token|secret|password|passwd|pwd|auth|api[-_]?key|apikey|signature|"
    r"credential|session|cookie|^sig$|^key$",
    re.IGNORECASE,
)


def is_sensitive_name(name: str) -> bool:
    return bool(SENSITIVE_NAME.search(name))


def redact_url(url: str) -> str:
    """Remove credentials and sensitive query values from a URL.

    Variable placeholders such as {{token}} are kept as written, because they
    hold no secret themselves.
    """
    try:
        parts = urlsplit(url)
    except ValueError:
        return url.split("?", 1)[0]
    netloc = parts.netloc.rsplit("@", 1)[-1]
    query = parse_qsl(parts.query, keep_blank_values=True)
    redacted_query = urlencode(
        [
            (name, REDACTED if is_sensitive_name(name) and "{{" not in value else value)
            for name, value in query
        ],
        safe="{}[]",
    )
    return urlunsplit(
        (parts.scheme, netloc, parts.path, redacted_query, parts.fragment)
    )
