import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.request import SavedRequest
from app.models.collections import Collection
from app.schemas.request import check_body
from app.schemas.saved_request import (
    SavedRequestCreate,
    SavedRequestUpdate,
    SavedRequestResponse,
)
from app.dependencies.auth import get_current_user
from app.models.user import User


router = APIRouter(
    prefix="/api/v1/saved-requests",
    tags=["Saved Requests"]
)


def serialize_request(request):
    return {
        "id": request.id,
        "name": request.name,
        "method": request.method,
        "url": request.url,
        "headers": json.loads(request.headers or "{}"),
        "params": json.loads(request.params or "{}"),
        "body_mode": request.body_mode or "json",
        "body": json.loads(request.body) if request.body is not None else None,
        "collection_id": request.collection_id,
        "created_at": request.created_at,
    }


# CREATE
@router.post("/", response_model=SavedRequestResponse)
def create_request(
    payload: SavedRequestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Validate collection ownership if provided
    if payload.collection_id is not None:
        collection = db.query(Collection).filter(
            Collection.id == payload.collection_id,
            Collection.user_id == current_user.id
        ).first()

        if not collection:
            raise HTTPException(
                status_code=404,
                detail="Collection not found"
            )

    new_request = SavedRequest(
        name=payload.name,
        method=payload.method,
        url=payload.url,
        headers=json.dumps(payload.headers),
        params=json.dumps(payload.params),
        body_mode=payload.body_mode,
        body=json.dumps(payload.body) if payload.body is not None else None,
        collection_id=payload.collection_id,
        user_id=current_user.id
    )

    db.add(new_request)
    db.commit()
    db.refresh(new_request)

    return serialize_request(new_request)


# READ ALL
@router.get("/", response_model=list[SavedRequestResponse])
def get_requests(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    requests = db.query(SavedRequest).filter(
        SavedRequest.user_id == current_user.id
    ).order_by(
        SavedRequest.id.desc()
    ).all()

    return [serialize_request(r) for r in requests]


# READ ONE
@router.get("/{request_id}", response_model=SavedRequestResponse)
def get_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    request = db.query(SavedRequest).filter(
        SavedRequest.id == request_id,
        SavedRequest.user_id == current_user.id
    ).first()

    if not request:
        raise HTTPException(
            status_code=404,
            detail="Request not found"
        )

    return serialize_request(request)


# UPDATE
@router.put("/{request_id}", response_model=SavedRequestResponse)
def update_request(
    request_id: int,
    payload: SavedRequestUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    request = db.query(SavedRequest).filter(
        SavedRequest.id == request_id,
        SavedRequest.user_id == current_user.id
    ).first()

    if not request:
        raise HTTPException(
            status_code=404,
            detail="Request not found"
        )

    updates = payload.model_dump(exclude_unset=True)

    # Validate collection ownership if it is being updated
    if "collection_id" in updates and updates["collection_id"] is not None:
        collection = db.query(Collection).filter(
            Collection.id == updates["collection_id"],
            Collection.user_id == current_user.id
        ).first()

        if not collection:
            raise HTTPException(
                status_code=404,
                detail="Collection not found"
            )

    # The body must still match its mode after this update.
    body_mode = updates.get("body_mode") or request.body_mode or "json"
    body = (
        updates["body"] if "body" in updates
        else json.loads(request.body) if request.body is not None else None
    )
    try:
        check_body(body_mode, body)
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error))
    if updates.get("body_mode") is None:
        updates.pop("body_mode", None)
    for field, value in updates.items():
        if field in {"headers", "params", "body"}:
            value = json.dumps(value) if value is not None else None

        setattr(request, field, value)

    db.commit()
    db.refresh(request)

    return serialize_request(request)


# DELETE
@router.delete("/{request_id}")
def delete_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    request = db.query(SavedRequest).filter(
        SavedRequest.id == request_id,
        SavedRequest.user_id == current_user.id
    ).first()

    if not request:
        raise HTTPException(
            status_code=404,
            detail="Request not found"
        )

    db.delete(request)
    db.commit()

    return {"message": "Request deleted successfully"}
