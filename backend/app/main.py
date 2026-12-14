from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware


from app.models.request import SavedRequest
from app.models.request import SavedRequest
from app.models.collections import Collection
from app.models.request_history import RequestHistory
from app.models.environment import Environment
from app.models.user import User

from app.database import Base, engine, add_missing_columns

from app.router.requests import router as requests_router
from app.router.saved_request import router as saved_requests_router
from app.router.collections import router as collections_router
from app.router.histroy import router as history_router
from app.router.environment import router as environment_router
from app.router.auth import router as auth_router


Base.metadata.create_all(bind=engine)
add_missing_columns()

app = FastAPI(
    title="APIVault",
    description="A simple API testing platform",
    version="1.0.0"
)

# Origins allowed to call the API from a browser (the Next.js dev server).
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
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