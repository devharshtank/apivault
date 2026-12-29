import logging
import os
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware


from app.models.request import SavedRequest
from app.models.request import SavedRequest
from app.models.collections import Collection
from app.models.request_history import RequestHistory
from app.models.environment import Environment
from app.models.user import User

from app.database import Base, engine, add_missing_columns
from app.services.encrypt_existing import encrypt_existing_rows

from app.router.requests import router as requests_router
from app.router.saved_request import router as saved_requests_router
from app.router.collections import router as collections_router
from app.router.histroy import router as history_router
from app.router.environment import router as environment_router
from app.router.auth import router as auth_router


load_dotenv()
# httpx logs every outgoing URL at INFO, and URLs can carry secrets in the query.
logging.getLogger("httpx").setLevel(logging.WARNING)
logging.getLogger("httpcore").setLevel(logging.WARNING)
Base.metadata.create_all(bind=engine)
add_missing_columns()
encrypt_existing_rows()

app = FastAPI(
    title="PUSHAN",
    description=(
        "PUSHAN is a developer-friendly API testing and documentation platform "
        "that helps developers build, test, organize, and understand APIs."
    ),
    version="1.0.0"
)

# Origins allowed to call the API from a browser. Set CORS_ORIGINS to a
# comma-separated list in production; the default is the Next.js dev server.
cors_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"
    ).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def hello():
    return {"message": "hello"}

@app.get("/health")
def health():
    return {"status":"healthy"}

app.include_router(requests_router)
app.include_router(saved_requests_router)
app.include_router(collections_router)
app.include_router(history_router)
app.include_router(environment_router)
app.include_router(auth_router)