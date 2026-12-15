from typing import Any, Literal

from pydantic import BaseModel, Field, model_validator

BodyMode = Literal["json", "text", "form"]


def check_body(body_mode: str, body: Any) -> None:
    """Raise ValueError when the body does not match its mode.

    json: any JSON value (object, array, string, number, boolean).
    text: a string, sent as-is.
    form: an object of string values, sent as application/x-www-form-urlencoded.
    """
    if body is None:
        return
    if body_mode == "text" and not isinstance(body, str):
        raise ValueError("A text body must be a string.")
    if body_mode == "form":
        if not isinstance(body, dict) or not all(
            isinstance(key, str) and isinstance(value, str)
            for key, value in body.items()
        ):
            raise ValueError("A form body must be an object of string values.")


class APIRequest(BaseModel):
    method: str = Field(
        default="GET",
        pattern="^(GET|POST|PUT|PATCH|DELETE)$"
    )
    url: str
    environment_id: int | None = None
    headers: dict[str, str] = Field(default_factory=dict)
    params: dict[str, str] = Field(default_factory=dict)
    body_mode: BodyMode = "json"
    body: Any | None = None

    @model_validator(mode="after")
    def body_matches_mode(self):
        check_body(self.body_mode, self.body)
        return self
