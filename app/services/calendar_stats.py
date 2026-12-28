"""Calendar statistics, worked out from a list of events.

Nothing here touches the database. Days, weeks and months are local ones, in
the app timezone.
"""

from collections.abc import Iterable
from datetime import date, datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo

from app.core import config
from app.models.models import CalendarEvent

UP_NEXT_LIMIT = 3

Interval = tuple[datetime, datetime]


def get_timezone() -> ZoneInfo:
    return ZoneInfo(config.REMINDER_TIMEZONE)


def local_time(day: date, at: time = time.min) -> datetime:
    """The moment a local day reaches `at` (midnight by default), in UTC."""
    return datetime.combine(day, at, get_timezone()).astimezone(timezone.utc)


def week_bounds(day: date) -> Interval:
    monday = day - timedelta(days=day.weekday())
    return local_time(monday), local_time(monday + timedelta(days=7))


def month_bounds(day: date) -> Interval:
    first = day.replace(day=1)
    next_month = (first + timedelta(days=32)).replace(day=1)
    return local_time(first), local_time(next_month)


def _overlapping(events: Iterable[CalendarEvent], bounds: Interval) -> list[CalendarEvent]:
    start, end = bounds
    return [event for event in events if event.start_at < end and event.end_at > start]


def _busy_intervals(events: Iterable[CalendarEvent], bounds: Interval) -> list[Interval]:
    """Timed events cut to `bounds`, with overlapping ones merged."""
    start, end = bounds
    merged: list[Interval] = []

    for event in sorted(_overlapping(events, bounds), key=lambda event: event.start_at):
        if event.all_day:
            continue

        busy_start, busy_end = max(event.start_at, start), min(event.end_at, end)

        if merged and busy_start <= merged[-1][1]:
            merged[-1] = (merged[-1][0], max(merged[-1][1], busy_end))
        else:
            merged.append((busy_start, busy_end))

    return merged


def _busy_hours(events: Iterable[CalendarEvent], bounds: Interval) -> float:
    busy = _busy_intervals(events, bounds)
    return sum((end - start).total_seconds() for start, end in busy) / 3600


def compute_week(events: list[CalendarEvent], week_of: date) -> dict:
    monday = week_of - timedelta(days=week_of.weekday())
    days = [monday + timedelta(days=offset) for offset in range(7)]
    hours = [
        _busy_hours(events, (local_time(day), local_time(day + timedelta(days=1))))
        for day in days
    ]

    return {
        "start": monday,
        "events": len(_overlapping(events, week_bounds(week_of))),
        "booked_hours": round(sum(hours), 1),
        "hours_per_day": [round(value, 1) for value in hours],
    }


def compute_up_next(events: list[CalendarEvent], now: datetime) -> list[CalendarEvent]:
    """The next events. An all-day event counts until its last day is over."""
    upcoming = [
        event
        for event in events
        if event.start_at >= now or (event.all_day and event.end_at > now)
    ]
    return sorted(upcoming, key=lambda event: event.start_at)[:UP_NEXT_LIMIT]


def compute_writing_month(events: list[CalendarEvent], today: date) -> dict:
    bounds = month_bounds(today)
    writing = [event for event in _overlapping(events, bounds) if event.is_writing]

    return {"hours": round(_busy_hours(writing, bounds), 1), "blocks": len(writing)}


def compute_free_today(events: list[CalendarEvent], now: datetime) -> dict:
    """Free time left today, between the configured start and end of the day."""
    today = now.astimezone(get_timezone()).date()
    start = max(now, local_time(today, config.CALENDAR_DAY_START))
    end = local_time(today, config.CALENDAR_DAY_END)

    if start >= end:
        return {"free_minutes": 0, "longest_gap_minutes": 0}

    gaps = []
    free_from = start
    for busy_start, busy_end in _busy_intervals(events, (start, end)):
        gaps.append(busy_start - free_from)
        free_from = busy_end
    gaps.append(end - free_from)

    return {
        "free_minutes": int(sum(gaps, timedelta()).total_seconds() // 60),
        "longest_gap_minutes": int(max(gaps).total_seconds() // 60),
    }


def compute_stats(events: list[CalendarEvent], week_of: date, now: datetime) -> dict:
    """All calendar statistics at `now` (timezone-aware)."""
    today = now.astimezone(get_timezone()).date()

    return {
        "week": compute_week(events, week_of),
        "up_next": compute_up_next(events, now),
        "writing_month": compute_writing_month(events, today),
        "free_today": compute_free_today(events, now),
    }
