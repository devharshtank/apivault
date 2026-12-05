import json
import time

import httpx
from fastapi import HTTPException

from app.schemas.request import APIRequest


async def execute_request(api_request: APIRequest):
    start_time = time.perf_counter()

    try:
        async with httpx.AsyncClient(
            timeout=30.0,
            follow_redirects=True
        ) as client:

            response = await client.request(
                method=api_request.method,
                url=str(api_request.url),
                headers=api_request.headers,
                params=api_request.params,
                json=api_request.body
            )

        elapsed_time = round(
            (time.perf_counter() - start_time) * 1000, 2
        )

        try:
            response_body = response.json()
            formatted_body = json.dumps(
                response_body,
                indent=2,
                ensure_ascii=False
            )
            body_type = "json"

        except ValueError:
            response_body = response.text
            formatted_body = response.text
            body_type = "text"

        return {
            "status_code": response.status_code,
            "status_text": response.reason_phrase,
            "success": response.is_success,
            "time_ms": elapsed_time,
            "size_bytes": len(response.content),
            "body_type": body_type,
            "headers": dict(response.headers),
            "body": response_body,
            "formatted_body": formatted_body
        }

    except httpx.TimeoutException:
        raise HTTPException(
            status_code=504,
            detail="The API request timed out."
        )

    except httpx.RequestError:
        raise HTTPException(
            status_code=502,
            detail="Could not connect to the target API."
        )