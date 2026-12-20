from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.request_history import RequestHistory
from app.models.user import User
from app.schemas.history import HistoryResponse

router = APIRouter(
    prefix = "/api/v1/history",
    tags = ["Request Histroy"]
)

@router.get("/", response_model=list[HistoryResponse])
def get_histroy(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    history = db.query(RequestHistory).filter(
        RequestHistory.user_id == current_user.id
    ).order_by(
        RequestHistory.id.desc()
    ).all()

    return history

@router.delete("/")
def delete_histroy(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Only the current user's rows are deleted.
    db.query(RequestHistory).filter(
        RequestHistory.user_id == current_user.id
    ).delete()
    db.commit()

    return {
        "message": "Request history cleared successfully"
    }
