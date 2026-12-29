from sqlalchemy import Column, Integer, String, DateTime
from sqlalchemy.sql import func
from sqlalchemy import ForeignKey
from sqlalchemy.orm import relationship

from app.database import Base
from app.services.encryption import EncryptedText


class SavedRequest(Base):
    __tablename__ = "saved_requests"

    id = Column(Integer, primary_key=True, index=True)

    name = Column(String(100), nullable=False)

    method = Column(String(10), nullable=False)

    url = Column(String(2048), nullable=False)

    headers = Column(EncryptedText, nullable=True)

    params = Column(EncryptedText, nullable=True)

    body_mode = Column(
        String(10), nullable=False, default="json", server_default="json"
    )
    body = Column(EncryptedText, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    collection_id = Column(
    Integer,
    ForeignKey("collections.id"),
    nullable=True
    )

    collection = relationship(
    "Collection",
    back_populates="requests"
    )

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    user = relationship(
        "User",
        back_populates="saved_requests"
    )