from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.models.request import SavedRequest
from app.router.saved_request import serialize_request

from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.collections import Collection
from app.models.user import User
from app.schemas.collections import (
    CollectionCreate,
    CollectionResponse
)

router = APIRouter(
    prefix = "/api/v1/collections",
    tags = ["Collections"]
)


@router.get("/{collection_id}/requests")
def get_collection_requests(
    collection_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    collection = db.query(Collection).filter(
        Collection.id == collection_id,
        Collection.user_id == current_user.id
    ).first()

    if not collection:
        raise HTTPException(
            status_code=404,
            detail="Collection not found"
        )

    requests = db.query(SavedRequest).filter(
        SavedRequest.collection_id == collection_id,
        SavedRequest.user_id == current_user.id
    ).order_by(SavedRequest.id.desc()).all()

    return [serialize_request(r) for r in requests]

# CREATE COLLECTION
@router.post("/", response_model=CollectionResponse)
def create_collection(
    payload: CollectionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)):

    collection = Collection(
        name=payload.name,
        description= payload.description,
        user_id=current_user.id
    )

    db.add(collection)
    db.commit()
    db.refresh(collection)

    return collection


# GET ALL COLLECTIONS
@router.get("/", response_model=list[CollectionResponse])
def get_collections(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)):
    return db.query(Collection).filter(
        Collection.user_id == current_user.id
    ).all()

# GET SINGLE COLLECTION
@router.get("/{collection_id}", response_model=CollectionResponse)
def get_collection(
    collection_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    collection = db.query(Collection).filter(
        Collection.id == collection_id,
        Collection.user_id == current_user.id
    ).first()

    if not collection:
        raise HTTPException(
            status_code=404,
            detail="Collection not found"
        )

    return collection



# DELETE COLLECTION
@router.delete("/{collection_id}")
def delete_collection(
    collection_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    collection = db.query(Collection).filter(
        Collection.id == collection_id,
        Collection.user_id == current_user.id
    ).first()

    if not collection:
        raise HTTPException(
            status_code=404,
            detail="Collection not found"
        )

    db.delete(collection)
    db.commit()

    return {"message": "Collection deleted successfully"}
