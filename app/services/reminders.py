"""Weekend writing reminders for Substack.

Reminders show from Saturday evening until the end of Sunday, every week,
unless a Substack post was already published that week (Monday onwards).
"""

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core import config
from app.models import models

SATURDAY = 5
SUNDAY = 6


@dataclass(frozen=True)
class Reminder:
    id: str
    kind: str
    message: str
    days_since_last_post: int


def get_latest_substack_published_at(db: Session) -> datetime | None:
    """Publication date of the newest stored Substack post."""

    return (
        db.query(func.max(models.Document.published_at))
        .join(models.Source)
        .filter(models.Source.platform == models.SourcePlatform.SUBSTACK)
        .scalar()
    )


def _is_reminder_time(now: datetime) -> bool:
    if now.weekday() == SATURDAY:
        return now.hour >= config.REMINDER_START_HOUR

    return now.weekday() == SUNDAY


def compute_reminders(
    latest_published_at: datetime | None,
    now: datetime,
) -> list[Reminder]:
    """Return the reminders to show at `now` (timezone-aware)."""

    if latest_published_at is None:
        return []

    if latest_published_at.tzinfo is None:
        latest_published_at = latest_published_at.replace(tzinfo=timezone.utc)

    tz = ZoneInfo(config.REMINDER_TIMEZONE)
    now = now.astimezone(tz)
    latest = latest_published_at.astimezone(tz)

    monday = now.date() - timedelta(days=now.weekday())

    if not _is_reminder_time(now) or latest.date() >= monday:
        return []

    days_since = (now.date() - latest.date()).days

    # The ISO week in the id brings a dismissed reminder back the next week.
    iso = now.isocalendar()
    week_key = f"{iso.year}-W{iso.week:02d}"

    reminders = [
        Reminder(
            id=f"substack-saturday-{week_key}",
            kind="saturday",
            message="The weekend is near, and you haven't published this week's article yet.",
            days_since_last_post=days_since,
        )
    ]

    if days_since >= config.REMINDER_GAP_DAYS:
        weeks = days_since // 7
        reminders.append(
            Reminder(
                id=f"substack-gap-{week_key}",
                kind="gap",
                message=f"Last published {weeks} {'week' if weeks == 1 else 'weeks'} ago.",
                days_since_last_post=days_since,
            )
        )

    return reminders
