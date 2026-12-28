from datetime import date, datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import AwareDatetime
from sqlalchemy.orm import Session

from app.core.current_user import get_current_user_id
from app.database.database import get_db
from app.models.models import CalendarEvent
from app.schemas import schemas
from app.services import calendar

router = APIRouter(prefix="/calendar", tags=["calendar"])


def get_event(event_id: int, db: Session = Depends(get_db)) -> CalendarEvent:
    event = db.get(CalendarEvent, event_id)
    if event is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Event not found.")

    return event


@router.get("/events", response_model=list[schemas.CalendarEventOut])
def list_events(start: AwareDatetime, end: AwareDatetime, db: Session = Depends(get_db)):
    try:
        return calendar.list_events(db, start, end)
    except calendar.InvalidEventError as exc:
        raise HTTPException(422, str(exc)) from exc


@router.post(
    "/events",
    response_model=schemas.CalendarEventOut,
    status_code=status.HTTP_201_CREATED,
)
def create_event(
    body: schemas.CalendarEventIn,
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    try:
        return calendar.save_event(db, CalendarEvent(), body.model_dump(), user_id)
    except calendar.InvalidEventError as exc:
        raise HTTPException(422, str(exc)) from exc


@router.patch("/events/{event_id}", response_model=schemas.CalendarEventOut)
def update_event(
    body: schemas.CalendarEventUpdate,
    event: CalendarEvent = Depends(get_event),
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    try:
        return calendar.save_event(
            db, event, body.model_dump(exclude_unset=True), user_id
        )
    except calendar.InvalidEventError as exc:
        raise HTTPException(422, str(exc)) from exc


@router.delete("/events/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(
    event: CalendarEvent = Depends(get_event),
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    calendar.delete_event(db, event, user_id)


@router.get("/stats", response_model=schemas.CalendarStatsResponse)
def get_stats(week_of: date | None = None, db: Session = Depends(get_db)):
    return calendar.get_stats(db, week_of, datetime.now(timezone.utc))
