from fastapi import FastAPI

from app.router.requests import router as requests_router
from app.router.saved_request import router as saved_requests_router

from app.models.request import SavedRequest
from app.database import Base, engine


Base.metadata.create_all(bind=engine)


app = FastAPI(
    title="APIVault",
    description="A simple API testing platform",
    version="1.0.0"
)

@app.get("/")
def hello():
    return {"message": "hello"}

@app.get("/health")
def health():
    return {"status":"healthy"}

app.include_router(requests_router)
app.include_router(saved_requests_router)