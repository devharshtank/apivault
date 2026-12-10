from datetime import datetime
from pydantic import BaseModel, ConfigDict


class HistoryResponse(BaseModel):
    id: int
    method: str
    url: str
    status_code: int | None
    time_ms: float | None
    created_at: datetime | None

    model_config = ConfigDict(from_attributes=True)
