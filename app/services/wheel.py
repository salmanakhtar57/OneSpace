"""Wheel of life: a 1-10 score for each life area, tracked over time.

Scores are stored per day. Weekly, monthly, quarterly and five-month views are
all worked out from those daily scores, so changing the range loses nothing.
"""

from dataclasses import dataclass, field
from datetime import date, datetime, timedelta
from typing import Literal
from zoneinfo import ZoneInfo

from sqlalchemy.orm import Session

from app.core import config
from app.models import models

WheelRange = Literal["weekly", "monthly", "quarterly", "five_months"]
WheelArea = Literal[
    "friends",
    "family",
    "romantic",
    "heart",
    "mind",
    "body",
    "growth",
    "money",
    "mission",
]

MONTHS_PER_PERIOD = {"monthly": 1, "quarterly": 3, "five_months": 5}

# Month periods are counted from here, so five-month periods run
# Jan-May 2026, Jun-Oct 2026, Nov 2026-Mar 2027 and so on.
FIRST_YEAR = 2026


@dataclass
class Period:
    start: date
    end: date
    scores: dict[str, int] = field(default_factory=dict)


def get_today() -> date:
    return datetime.now(ZoneInfo(config.REMINDER_TIMEZONE)).date()


def _month_start(months: int) -> date:
    """First day of the month `months` after January of FIRST_YEAR."""
    return date(FIRST_YEAR + months // 12, months % 12 + 1, 1)


def get_period(day: date, range_: WheelRange) -> tuple[date, date]:
    """First and last day of the period that contains `day`."""
    if range_ == "weekly":
        monday = day - timedelta(days=day.weekday())
        return monday, monday + timedelta(days=6)

    length = MONTHS_PER_PERIOD[range_]
    months = (day.year - FIRST_YEAR) * 12 + day.month - 1
    first = months // length * length

    return _month_start(first), _month_start(first + length) - timedelta(days=1)


def build_periods(
    entries: list[tuple[date, str, int]],
    range_: WheelRange,
    today: date,
) -> list[Period]:
    """Group (day, area, score) entries into periods, newest first.

    Each area keeps its latest score in the period. The current period is
    always included, even when it has no scores yet.
    """
    start, end = get_period(today, range_)
    periods = {start: Period(start, end)}

    for day, area, score in sorted(entries):
        start, end = get_period(day, range_)
        periods.setdefault(start, Period(start, end)).scores[area] = score

    return sorted(periods.values(), key=lambda period: period.start, reverse=True)


def get_wheel(db: Session, range_: WheelRange, today: date) -> dict:
    entries = [
        (row.scored_on, row.area, row.score)
        for row in db.query(models.WheelScore).all()
    ]

    return {
        "range": range_,
        "today_scores": {area: score for day, area, score in entries if day == today},
        "periods": build_periods(entries, range_, today),
    }


def save_score(db: Session, area: WheelArea, score: int | None, today: date) -> None:
    """Set today's score for an area. None removes it."""
    row = db.get(models.WheelScore, (today, area))

    if score is None:
        if row:
            db.delete(row)
    elif row:
        row.score = score
    else:
        db.add(models.WheelScore(scored_on=today, area=area, score=score))

    db.commit()
