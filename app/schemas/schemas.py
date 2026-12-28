from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, StringConstraints


# =========================
# Posts (Substack and Medium)
# =========================

class PostOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    url: str
    published_at: datetime | None
    created_at: datetime


class PostSyncResponse(BaseModel):
    fetched: int
    new: int
    skipped_duplicates: int
    skipped_empty: int
    message: str
    already_running: bool = False


# =========================
# Dashboard statistics
# =========================

class StatsResponse(BaseModel):
    substack_posts: int
    medium_posts: int
    last_published_at: datetime | None
    days_since_last_post: int | None
    last_synced_at: datetime | None


# =========================
# Reminders (Substack only)
# =========================

class ReminderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    kind: Literal["saturday", "gap"]
    message: str
    days_since_last_post: int


class RemindersResponse(BaseModel):
    reminders: list[ReminderOut]


# =========================
# Writing ideas
# =========================

class WritingIdeasResponse(BaseModel):
    summary: str
    ideas: list[str] = Field(max_length=3)


# =========================
# Wheel of life
# =========================

class WheelScoreIn(BaseModel):
    # None removes today's score.
    score: int | None = Field(ge=1, le=10)


class WheelPeriodOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    start: date
    end: date
    scores: dict[str, int]


class WheelResponse(BaseModel):
    range: str
    today_scores: dict[str, int]
    # Newest first. The first one is the current period.
    periods: list[WheelPeriodOut]


# =========================
# Calendar
# =========================

EventTitle = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)
]


# "#rrggbb", so events from other calendars can keep any colour they have.
EventColor = Annotated[
    str, StringConstraints(to_lower=True, pattern=r"^#[0-9a-fA-F]{6}$")
]


class CalendarEventIn(BaseModel):
    title: EventTitle
    notes: str | None = None
    start_at: AwareDatetime
    # Exclusive. An all-day event ends at midnight after its last day.
    end_at: AwareDatetime
    all_day: bool = False
    is_writing: bool = False
    # Null uses the app's own event colour.
    color: EventColor | None = None


class CalendarEventUpdate(BaseModel):
    # Only the fields that are sent change. Only notes and color can be null.
    title: EventTitle = None
    notes: str | None = None
    start_at: AwareDatetime = None
    end_at: AwareDatetime = None
    all_day: bool = None
    is_writing: bool = None
    color: EventColor | None = None


class CalendarEventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    notes: str | None
    start_at: datetime
    end_at: datetime
    all_day: bool
    is_writing: bool
    color: str | None


class CalendarWeekOut(BaseModel):
    start: date
    events: int
    booked_hours: float
    # Monday first.
    hours_per_day: list[float]


class UpNextOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    start_at: datetime
    all_day: bool
    color: str | None


class WritingMonthOut(BaseModel):
    hours: float
    blocks: int


class FreeTodayOut(BaseModel):
    free_minutes: int
    longest_gap_minutes: int


class CalendarStatsResponse(BaseModel):
    week: CalendarWeekOut
    up_next: list[UpNextOut]
    writing_month: WritingMonthOut
    free_today: FreeTodayOut


# =========================
# Recent activity
# =========================

class ActivityOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    kind: str
    entity_type: str
    entity_id: int | None
    title: str
    summary: str
    created_at: datetime


class ActivityPage(BaseModel):
    # Newest first.
    items: list[ActivityOut]
    page: int
    page_size: int
    total: int
    total_pages: int
