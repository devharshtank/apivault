from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.request_history import RequestHistory

router = APIRouter(
    prefix = "/api/v1/history",
    tags = ["Request Histroy"]
)

@router.get("/")
def get_histroy(db: Session = Depends(get_db)):
    history = db.query(RequestHistory).order_by(
        RequestHistory.id.desc()
    ).all()

    return history

@router.delete("/")
def delete_histroy(db: Session = Depends(get_db)):
    db.query(RequestHistory).delete()
    db.commit()

    return {
        "message": "Request history cleared successfully"
    }