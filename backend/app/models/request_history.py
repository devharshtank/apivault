from sqlalchemy import Column, Integer, String, Float, DateTime
from sqlalchemy import func

from app.database import Base

class RequestHistory(Base):
    __tablename__ = "request_history"

    id = Column(Integer, primary_key=True,index=True)

    method = Column(String(10),nullable=False)
    
    url = Column(String(2048), nullable=False)

    status_code = Column(Integer, nullable=True)

    time_ms = Column(Float, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
