from datetime import datetime
from pydantic import BaseModel, ConfigDict

class SavedRequestCreate(BaseModel):
    name: str
    method: str
    url: str
    headers: dict[str, str] = {}
    params: dict[str, str] = {}
    body: dict | None = None
    collection_id: int | None = None
    

class SavedRequestUpdate(BaseModel):
    name: str | None = None
    method: str | None = None
    url: str | None = None
    headers: str | None = None
    headers: dict[str, str] | None = None
    params: dict[str, str] | None = None
    body: dict | None = None
    collection_id: int | None = None

class SavedRequestResponse(BaseModel):
    id: int
    name: str
    method: str
    url: str
    headers: dict
    params: dict
    body: dict | None
    created_at: datetime
    collection_id: int | None = None

    model_config = ConfigDict(from_attributes=True)