from datetime import datetime
from pydantic import BaseModel, ConfigDict

from app.schemas.limits import Description, Name


class CollectionCreate(BaseModel):
    name: Name
    description: Description | None = None


class CollectionResponse(BaseModel):
    id: int
    name: str
    description: str | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
