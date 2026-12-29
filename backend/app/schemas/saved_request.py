from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, model_validator

from app.schemas.limits import Method, Name, Url
from app.schemas.request import BodyMode, check_body


class SavedRequestCreate(BaseModel):
    name: Name
    method: Method
    url: Url
    headers: dict[str, str] = {}
    params: dict[str, str] = {}
    body_mode: BodyMode = "json"
    body: Any | None = None
    collection_id: int | None = None

    @model_validator(mode="after")
    def body_matches_mode(self):
        check_body(self.body_mode, self.body)
        return self


class SavedRequestUpdate(BaseModel):
    name: Name | None = None
    method: Method | None = None
    url: Url | None = None
    headers: dict[str, str] | None = None
    params: dict[str, str] | None = None
    body_mode: BodyMode | None = None
    body: Any | None = None
    collection_id: int | None = None


class SavedRequestResponse(BaseModel):
    id: int
    name: str
    method: str
    url: str
    headers: dict
    params: dict
    body_mode: BodyMode
    body: Any | None
    created_at: datetime
    collection_id: int | None = None

    model_config = ConfigDict(from_attributes=True)
