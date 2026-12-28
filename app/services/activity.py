"""Recent activity: a log of what the user did in the app."""

from sqlalchemy.orm import Session

from app.models.models import ActivityLog


def log_activity(
    db: Session,
    *,
    user_id: str,
    kind: str,
    entity_type: str,
    entity_id: int | None,
    title: str,
    summary: str,
) -> None:
    """Add an activity row to the current transaction.

    It does not commit. The caller commits it together with the change it
    describes, so a failed change leaves no activity behind.
    """
    db.add(
        ActivityLog(
            user_id=user_id,
            kind=kind,
            entity_type=entity_type,
            entity_id=entity_id,
            title=title,
            summary=summary,
        )
    )


def get_activity(db: Session, user_id: str, page: int, page_size: int) -> dict:
    """One page of the user's activity, newest first. Pages start at 1."""
    query = db.query(ActivityLog).filter(ActivityLog.user_id == user_id)
    total = query.count()
    items = (
        query.order_by(ActivityLog.created_at.desc(), ActivityLog.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    return {
        "items": items,
        "page": page,
        "page_size": page_size,
        "total": total,
        "total_pages": -(-total // page_size),
    }
