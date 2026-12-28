from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.schemas import schemas
from app.services import wheel

router = APIRouter(prefix="/wheel", tags=["wheel of life"])


@router.get("", response_model=schemas.WheelResponse)
def get_wheel(
    range_: wheel.WheelRange = Query("weekly", alias="range"),
    db: Session = Depends(get_db),
):
    return wheel.get_wheel(db, range_, wheel.get_today())


@router.put("/scores/{area}", response_model=schemas.WheelResponse)
def save_score(
    area: wheel.WheelArea,
    body: schemas.WheelScoreIn,
    range_: wheel.WheelRange = Query("weekly", alias="range"),
    db: Session = Depends(get_db),
):
    today = wheel.get_today()
    wheel.save_score(db, area, body.score, today)

    return wheel.get_wheel(db, range_, today)
