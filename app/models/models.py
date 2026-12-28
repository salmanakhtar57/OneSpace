import enum

from sqlalchemy import BigInteger, Column, Date, DateTime, Enum, ForeignKey, Integer, Text, UniqueConstraint, JSON, String
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database.database import Base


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
