from fastapi import FastAPI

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