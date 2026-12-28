from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.current_user import get_current_user_id
from app.database.database import get_db
from app.schemas import schemas
from app.services import activity

router = APIRouter(prefix="/activity", tags=["activity"])


@router.get("", response_model=schemas.ActivityPage)
def get_activity(
    page: int = Query(1, ge=1, le=1_000_000),
    page_size: int = Query(10, ge=1, le=100),
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    return activity.get_activity(db, user_id, page, page_size)
