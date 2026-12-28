from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, declarative_base

from app.core import config

# pool_pre_ping replaces connections the server has closed (restart, idle timeout)
# instead of failing the next request with them.
engine = create_engine(config.DATABASE_URL, pool_pre_ping=True)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def init_db() -> None:
    """Create any missing tables and columns. Safe to run on every start."""
    # Import the models so their tables are registered on Base.metadata.
    from app.models import models  # noqa: F401

    Base.metadata.create_all(bind=engine)

    # create_all does not add new columns to tables that already exist.
    with engine.begin() as connection:
        connection.execute(
            text("ALTER TABLE calendar_events ADD COLUMN IF NOT EXISTS color VARCHAR(7)")
        )


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
