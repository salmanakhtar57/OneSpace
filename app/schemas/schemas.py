from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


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
