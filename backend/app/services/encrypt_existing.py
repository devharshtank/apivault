"""Encrypt rows that were saved before encryption was added."""
from sqlalchemy import Text, cast
from sqlalchemy.orm.attributes import flag_modified

from app.database import SessionLocal
from app.models.environment import Environment
from app.models.request import SavedRequest
from app.services.encryption import PREFIX

SECRET_COLUMNS = [
    # A JSON column holds the encrypted value as a quoted JSON string.
    (Environment.variables, f'"{PREFIX}%'),
    (SavedRequest.headers, f"{PREFIX}%"),
    (SavedRequest.params, f"{PREFIX}%"),
    (SavedRequest.body, f"{PREFIX}%"),
]


def encrypt_existing_rows() -> None:
    """Runs at every start. It finds nothing to do once all rows are encrypted."""
    with SessionLocal() as db:
        for column, encrypted_pattern in SECRET_COLUMNS:
            plain_rows = db.query(column.class_).filter(
                cast(column, Text).not_like(encrypted_pattern)
            )
            for row in plain_rows:
                # Saving the unchanged value sends it through encryption.
                flag_modified(row, column.key)
        db.commit()
