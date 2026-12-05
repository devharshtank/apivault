from fastapi import APIRouter

from app.schemas.request import APIRequest
from app.services.http_client import execute_request

router = APIRouter(
    prefix = '/api/v1/requests',
    tags = ["API Requests"]
)

@router.post("/send")
async def send_request(payload: APIRequest):
    return await execute_request(payload)