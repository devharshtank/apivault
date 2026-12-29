import os
import tempfile

# Must be set before the app is imported, because the engine is created on import.
# Every test empties the database, so a separate variable is used to choose
# another one. DATABASE_URL may point at real data.
os.environ["DATABASE_URL"] = (
    os.getenv("TEST_DATABASE_URL") or f"sqlite:///{tempfile.mkdtemp()}/test.db"
)
os.environ["SECRET_KEY"] = "test-secret-key-not-for-production"
os.environ["ENCRYPTION_KEY"] = "test-encryption-key-not-for-production"

import pytest
from fastapi.testclient import TestClient

from app.database import Base, engine
from app.main import app
from app.services.rate_limit import login_limiter, register_limiter, send_limiter


@pytest.fixture()
def client():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    for limiter in (login_limiter, register_limiter, send_limiter):
        limiter.reset()
    with TestClient(app) as test_client:
        yield test_client


def register_and_login(client, email, password="password123"):
    client.post(
        "/api/v1/auth/register", json={"email": email, "password": password}
    )
    response = client.post(
        "/api/v1/auth/login", json={"email": email, "password": password}
    )
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


@pytest.fixture()
def alice(client):
    return register_and_login(client, "alice@example.com")


@pytest.fixture()
def bob(client):
    return register_and_login(client, "bob@example.com")
