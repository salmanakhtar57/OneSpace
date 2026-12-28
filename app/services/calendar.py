"""Calendar events the user schedules inside the app."""

from datetime import date, datetime, timedelta

from sqlalchemy.orm import Session

from app.models.models import CalendarEvent
from app.services.calendar_stats import (
    compute_stats,
    get_timezone,
    local_time,
    month_bounds,
    week_bounds,
)

MAX_RANGE = timedelta(days=100)


class InvalidEventError(ValueError):
    """The event or range is not allowed. The message is shown to the user."""


def _check_times(start: datetime, end: datetime, all_day: bool) -> tuple[datetime, datetime]:
    """Validate an event's times. All-day events are widened to whole local days."""
    if end <= start:
        raise InvalidEventError("End must be after start.")

    first_day = start.astimezone(get_timezone()).date()

    if all_day:
        # The end is exclusive, so an event ending at midnight skips that day.
        last_day = (end - timedelta(microseconds=1)).astimezone(get_timezone()).date()
        return local_time(first_day), local_time(last_day + timedelta(days=1))

    if end.astimezone(get_timezone()).date() != first_day:
        raise InvalidEventError("Timed events must start and end on the same day.")

    return start, end


def list_events(db: Session, start: datetime, end: datetime) -> list[CalendarEvent]:
    """Events overlapping the range, ordered by start."""
    if end <= start:
        raise InvalidEventError("End must be after start.")
    if end - start > MAX_RANGE:
        raise InvalidEventError(f"The range cannot be longer than {MAX_RANGE.days} days.")

    return (
        db.query(CalendarEvent)
        .filter(CalendarEvent.start_at < end, CalendarEvent.end_at > start)
        .order_by(CalendarEvent.start_at, CalendarEvent.id)
        .all()
    )


def save_event(db: Session, event: CalendarEvent, values: dict) -> CalendarEvent:
    """Apply `values` to a new or existing event and store it."""
    start, end = _check_times(
        values.get("start_at", event.start_at),
        values.get("end_at", event.end_at),
        values.get("all_day", event.all_day),
    )

    for name, value in {**values, "start_at": start, "end_at": end}.items():
        setattr(event, name, value)

    db.add(event)
    db.commit()
    db.refresh(event)

    return event


def get_stats(db: Session, week_of: date | None, now: datetime) -> dict:
    today = now.astimezone(get_timezone()).date()
    week_of = week_of or today

    # Everything the statistics can need: the week, this month and the future.
    earliest = min(week_bounds(week_of)[0], month_bounds(today)[0])
    events = db.query(CalendarEvent).filter(CalendarEvent.end_at > earliest).all()

    return compute_stats(events, week_of, now)
