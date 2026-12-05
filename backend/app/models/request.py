from sqlalchemy import Column, Integer, String, Text, DateTime
from sqlalchemy.sql import func

from app.database import Base


class SavedRequest(Base):
    __tablename__ = "saved_requests"

    id = Column(Integer, primary_key=True, index=True)

    name = Column(String(100), nullable=False)

    method = Column(String(10), nullable=False)

    url = Column(String(2048), nullable=False)

    headers = Column(Text, nullable=True)

    params = Column(Text, nullable=True)

    body = Column(Text, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )