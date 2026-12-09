from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.models.request import SavedRequest
from app.router.saved_request import serialize_request

from app.database import get_db
from app.models.collections import Collection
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
    db: Session = Depends(get_db)
):
    collection = db.query(Collection).filter(
        Collection.id == collection_id
    ).first()

    if not collection:
        raise HTTPException(
            status_code=404,
            detail="Collection not found"
        )

    requests = db.query(SavedRequest).filter(
        SavedRequest.collection_id == collection_id
    ).order_by(SavedRequest.id.desc()).all()

    return [serialize_request(r) for r in requests]

# CREATE COLLECTION
@router.post("/", response_model=CollectionResponse)
def create_collection(
    payload: CollectionCreate,
    db: Session = Depends(get_db)):

    collection = Collection(
        name=payload.name,
        description= payload.description
    )

    db.add(collection)
    db.commit()
    db.refresh(collection)

    return collection


# GET ALL COLLECTIONS
@router.get("/", response_model=list[CollectionResponse])
def get_collections(db: Session = Depends(get_db)):
    return db.query(Collection).all()

# GET SINGLE COLLECTION
@router.get("/{collection_id}", response_model=CollectionResponse)
def get_collection(
    collection_id: int,
    db: Session = Depends(get_db)
):
    collection = db.query(Collection).filter(
        Collection.id == collection_id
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
    db: Session = Depends(get_db)
):
    collection = db.query(Collection).filter(
        Collection.id == collection_id
    ).first()

    if not collection:
        raise HTTPException(
            status_code=404,
            detail="Collection not found"
        )

    db.delete(collection)
    db.commit()

    return {"message": "Collection deleted successfully"}