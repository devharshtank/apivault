from app.services.redaction import redact_url


def test_sensitive_query_values_are_hidden():
    url = "https://api.example.com/v1/items?page=2&api_key=abc123&access_token=xyz"
    assert redact_url(url) == (
        "https://api.example.com/v1/items?page=2&api_key=[redacted]&access_token=[redacted]"
    )


def test_credentials_in_url_are_removed():
    assert redact_url("https://user:pw@example.com/a") == "https://example.com/a"


def test_variable_placeholders_are_kept():
    url = "{{base_url}}/items?token={{token}}&q=1"
    assert redact_url(url) == url


def test_plain_url_is_unchanged():
    url = "https://example.com/path?q=1&page=2"
    assert redact_url(url) == url
