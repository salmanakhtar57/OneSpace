import enum
from datetime import datetime, timezone

from sqlalchemy import BigInteger, Boolean, Column, Date, DateTime, Enum, ForeignKey, Index, Integer, Text, UniqueConstraint, JSON, String
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from sqlalchemy.types import TypeDecorator

from app.database.database import Base


class UtcDateTime(TypeDecorator):
    """A moment in time, always stored and returned in UTC with its timezone."""

    impl = DateTime(timezone=True)
    cache_ok = True

    def process_bind_param(self, value, dialect):
        return None if value is None else value.astimezone(timezone.utc)

    def process_result_value(self, value, dialect):
        if value is None:
            return None
        # SQLite, used in tests, does not keep the timezone.
        if value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value.astimezone(timezone.utc)


class SourcePlatform(str, enum.Enum):
    SUBSTACK = "substack"
    MEDIUM = "medium"


class Source(Base):
    """A place content comes from: a Substack publication or a Medium feed.
    Stored so a source can be re-synced without asking for its URL again."""

    __tablename__ = "sources"

    id = Column(BigInteger, primary_key=True)
    platform = Column(
        Enum(
            SourcePlatform,
            name="source_platform",
            values_callable=lambda platforms: [p.value for p in platforms],
        ),
        nullable=False,
    )
    # Publication or profile URL.
    url = Column(Text, nullable=False, unique=True)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    last_synced_at = Column(DateTime(timezone=True), nullable=True)

    documents = relationship(
        "Document", back_populates="source", cascade="all, delete-orphan", passive_deletes=True
    )


class Document(Base):
    """One Substack or Medium post."""

    __tablename__ = "documents"

    id = Column(BigInteger, primary_key=True)
    source_id = Column(
        BigInteger, ForeignKey("sources.id", ondelete="CASCADE"), nullable=False, index=True
    )
    # Dedupe key: the post's link.
    url = Column(Text, nullable=False, unique=True)
    title = Column(Text, nullable=False)
    published_at = Column(DateTime(timezone=True), nullable=True)
    raw_text = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())

    source = relationship("Source", back_populates="documents")


class WritingSuggestion(Base):
    __tablename__ = "writing_suggestions"
    __table_args__ = (
        UniqueConstraint("platform", name="uq_writing_suggestions_platform"),
    )

    id = Column(Integer, primary_key=True, autoincrement=True)
    platform = Column(String(20), nullable=False, default="substack")
    summary = Column(Text, nullable=False)
    ideas = Column(JSON, nullable=False)
    generated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )


class WheelScore(Base):
    """Wheel of life: the score given to one area on one day."""

    __tablename__ = "wheel_scores"

    scored_on = Column(Date, primary_key=True)
    area = Column(String(20), primary_key=True)
    score = Column(Integer, nullable=False)


class CalendarEvent(Base):
    """An event the user scheduled in the calendar."""

    __tablename__ = "calendar_events"

    id = Column(Integer, primary_key=True, autoincrement=True)
    title = Column(String(120), nullable=False)
    notes = Column(Text, nullable=True)
    start_at = Column(UtcDateTime, nullable=False, index=True)
    # Exclusive. An all-day event ends at local midnight after its last day.
    end_at = Column(UtcDateTime, nullable=False)
    all_day = Column(Boolean, nullable=False, default=False)
    # Counts toward "writing time".
    is_writing = Column(Boolean, nullable=False, default=False)
    # "#rrggbb", or null for the app's own event colour.
    color = Column(String(7), nullable=True)
    # Unused. Reserved for syncing with an external calendar.
    external_source = Column(String(20), nullable=True)
    external_id = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )


class ActivityLog(Base):
    """One thing the user did, such as creating a calendar event."""

    __tablename__ = "activity_log"
    __table_args__ = (Index("ix_activity_log_user_created", "user_id", "created_at"),)

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(String(64), nullable=False)
    # event_created, event_updated or event_deleted.
    kind = Column(String(40), nullable=False)
    entity_type = Column(String(40), nullable=False)
    # Not a foreign key, so the activity outlives what it describes.
    entity_id = Column(Integer, nullable=True)
    # The title at the time of the activity.
    title = Column(Text, nullable=False)
    summary = Column(Text, nullable=False)
    created_at = Column(
        UtcDateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )
