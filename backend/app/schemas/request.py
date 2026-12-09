from typing import Any
from pydantic import BaseModel, Field, HttpUrl

class APIRequest(BaseModel):
    method: str = Field(
        default = "GET",
         pattern="^(GET|POST|PUT|PATCH|DELETE)$"
    )
    url: str
    environment_id: int | None = None
    headers: dict[str, str] = Field(default_factory=dict)
    params: dict[str, str] = Field(default_factory=dict)
    body: dict[str, Any] | None = None