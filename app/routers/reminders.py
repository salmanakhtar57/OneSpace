from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.schemas import schemas
from app.services.reminders import (
    compute_reminders,
    get_latest_substack_published_at,
)

router = APIRouter(prefix="/reminders", tags=["reminders"])


@router.get("", response_model=schemas.RemindersResponse)
def get_reminders(db: Session = Depends(get_db)):
    reminders = compute_reminders(
        get_latest_substack_published_at(db),
        datetime.now(timezone.utc),
    )

    return {"reminders": reminders}
