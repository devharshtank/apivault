from sqlalchemy import Column, ForeignKey, String, DateTime, Integer
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base
from app.services.encryption import EncryptedJSON

class Environment(Base):
    __tablename__ = "environment"

    id = Column(Integer, primary_key=True, index=True)

    name = Column(String(100), nullable=False)

    variables = Column(EncryptedJSON, nullable=False, default=dict)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    user = relationship(
        "User",
        back_populates="environments"
    )