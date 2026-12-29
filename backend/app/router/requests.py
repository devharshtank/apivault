from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from fastapi import HTTPException
from app.models.environment import Environment
from app.services.environment_service import (
    replace_variables,
    replace_variables_in_data,
)
from app.services.rate_limit import send_limiter
from app.services.redaction import redact_url

from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.user import User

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
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    send_limiter.hit(str(current_user.id))

    # Stored in history instead of the resolved URL, so variable values
    # (often tokens) are never saved.
    history_url = redact_url(payload.url)
    if payload.environment_id is not None:
        environment = db.query(Environment).filter(
            Environment.id == payload.environment_id,
            Environment.user_id == current_user.id
        ).first()

        if not environment:
            raise HTTPException(
                status_code=404,
                detail="Environment not found"
            )

        variables = environment.variables
        payload = payload.model_copy(
            update={
                "url": replace_variables(payload.url, variables),
                "headers": {
                    key: replace_variables(value, variables)
                    for key, value in payload.headers.items()
                },
                "params": {
                    key: replace_variables(value, variables)
                    for key, value in payload.params.items()
                },
                "body": replace_variables_in_data(payload.body, variables),
            }
        )
    result = await execute_request(payload)

    history = RequestHistory(
        method=payload.method,
        url=history_url[:2048],
        status_code=result.get("status_code"),
        time_ms=result.get("time_ms"),
        user_id=current_user.id
    )

    db.add(history)
    db.commit()

    return result