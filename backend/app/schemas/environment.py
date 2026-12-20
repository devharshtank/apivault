from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field

class EnvironmentCreate(BaseModel):
    name: str
    variables: dict[str,str] = Field(default_factory=dict)

class EnvironmentUpdate(BaseModel):
    name: str | None = None
    variables: dict[str, str] | None = None

class EnvironmentResponse(BaseModel):
    id: int
    name: str
    variables: dict[str,str]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)