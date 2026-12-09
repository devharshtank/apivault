from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from fastapi import HTTPException
from app.models.environment import Environment
from app.services.environment_service import replace_variables

from app.database import get_db

from app.schemas.request import APIRequest
from app.services.http_client import execute_request

from app.models.request_history import RequestHistory

router = APIRouter(
    prefix = '/api/v1/requests',
    tags = ["API Requests"]
)


@router.post("/send")
async def send_request(
    payload: APIRequest,
    db: Session = Depends(get_db)
):
    if payload.environment_id is not None:
        environment = db.query(Environment).filter(
            Environment.id == payload.environment_id
        ).first()

        if not environment:
            raise HTTPException(
                status_code=404,
                detail="Environment not found"
            )

        resolved_url = replace_variables(
            payload.url,
            environment.variables
        )

        resolved_headers = {
            key: replace_variables(value, environment.variables)
            for key, value in payload.headers.items() 
        }

        resolved_params = {
            key: replace_variables(value, environment.variables)
            for key, value in payload.params.items()
        }

        payload = payload.model_copy(
        update={
        "url": resolved_url,
        "headers": resolved_headers,
        "params": resolved_params
        }
)

    result = await execute_request(payload)

    history = RequestHistory(
        method=payload.method,
        url=str(payload.url),
        status_code=result.get("status_code"),
        time_ms=result.get("time_ms")
    )

    db.add(history)
    db.commit()

    return result