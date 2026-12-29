"""Text limits. They match the column sizes in app/models.

SQLite ignores column sizes, but Postgres refuses longer values, so the API
checks them first and can return a clear message.
"""
from typing import Annotated

from pydantic import StringConstraints

Name = Annotated[str, StringConstraints(max_length=100)]
Description = Annotated[str, StringConstraints(max_length=500)]
Method = Annotated[str, StringConstraints(max_length=10)]
Url = Annotated[str, StringConstraints(max_length=2048)]
