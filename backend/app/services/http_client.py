import json
import time

import httpx
from fastapi import HTTPException

from app.schemas.request import APIRequest


async def execute_request(api_request: APIRequest):
    start_time = time.perf_counter()

    try:
        headers = dict(api_request.headers)
        body_kwargs = {}
        if api_request.body is not None:
            if api_request.body_mode == "json":
                body_kwargs["json"] = api_request.body
            elif api_request.body_mode == "form":
                body_kwargs["data"] = api_request.body
            else:
                body_kwargs["content"] = api_request.body.encode("utf-8")
                if not any(k.lower() == "content-type" for k in headers):
                    headers["Content-Type"] = "text/plain; charset=utf-8"
        async with httpx.AsyncClient(
            timeout=30.0,
            follow_redirects=True
        ) as client:

            response = await client.request(
                method=api_request.method,
                url=str(api_request.url),
                headers=headers,
                params=api_request.params,
                **body_kwargs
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