"""Encrypt secrets before they are written to the database.

Environment variables and saved requests often hold API keys. They are
encrypted with ENCRYPTION_KEY, which lives outside the database, so a copy of
the database alone does not reveal them.
"""
import base64
import hashlib
import json
import os

from cryptography.fernet import Fernet, InvalidToken
from dotenv import load_dotenv
from sqlalchemy import JSON, Text
from sqlalchemy.types import TypeDecorator

load_dotenv()

ENCRYPTION_KEY = os.getenv("ENCRYPTION_KEY")

if not ENCRYPTION_KEY:
    raise RuntimeError(
        "ENCRYPTION_KEY is missing. See backend/.env.example for how to create one."
    )
if len(ENCRYPTION_KEY) < 32:
    raise RuntimeError("ENCRYPTION_KEY must be at least 32 characters long.")

# Marks an encrypted value, so rows saved before encryption can still be read.
PREFIX = "enc:v1:"

# Fernet needs exactly 32 bytes; hashing accepts a key of any longer length.
_fernet = Fernet(
    base64.urlsafe_b64encode(hashlib.sha256(ENCRYPTION_KEY.encode("utf-8")).digest())
)


def encrypt(text: str) -> str:
    return PREFIX + _fernet.encrypt(text.encode("utf-8")).decode("ascii")


def decrypt(value: str) -> str:
    try:
        return _fernet.decrypt(value.removeprefix(PREFIX)).decode("utf-8")
    except InvalidToken:
        raise RuntimeError(
            "Stored data could not be decrypted. ENCRYPTION_KEY is not the key "
            "it was saved with."
        ) from None


def is_encrypted(value) -> bool:
    return isinstance(value, str) and value.startswith(PREFIX)


class EncryptedText(TypeDecorator):
    """A Text column whose contents are encrypted in the database."""

    impl = Text
    cache_ok = True

    def process_bind_param(self, value, dialect):
        return None if value is None else encrypt(value)

    def process_result_value(self, value, dialect):
        return decrypt(value) if is_encrypted(value) else value


class EncryptedJSON(TypeDecorator):
    """A JSON column that stores its value as one encrypted JSON string."""

    impl = JSON
    cache_ok = True

    def process_bind_param(self, value, dialect):
        return None if value is None else encrypt(json.dumps(value))

    def process_result_value(self, value, dialect):
        return json.loads(decrypt(value)) if is_encrypted(value) else value
