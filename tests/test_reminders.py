import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import patch
from zoneinfo import ZoneInfo

from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.core import config
from app.database.database import Base
from app.models import models
from app.services.reminders import (
    compute_reminders,
    get_latest_substack_published_at,
)

KARACHI = ZoneInfo("Asia/Karachi")


def local(year, month, day, hour=12, minute=0):
    return datetime(year, month, day, hour, minute, tzinfo=KARACHI)


# Week of Monday 2026-12-21 to Sunday 2026-12-27.
SATURDAY_EVENING = local(2026, 12, 26, 18)
LAST_WEEK = local(2026, 12, 18)


def kinds(latest, now):
    return [reminder.kind for reminder in compute_reminders(latest, now)]


class ComputeRemindersTests(unittest.TestCase):
    def setUp(self):
        # Do not depend on the developer's .env.
        settings = patch.multiple(
            config,
            REMINDER_TIMEZONE="Asia/Karachi",
            REMINDER_START_HOUR=18,
            REMINDER_GAP_DAYS=14,
        )
        settings.start()
        self.addCleanup(settings.stop)

    def test_window_opens_saturday_evening_and_closes_on_monday(self):
        cases = [
            (local(2026, 12, 25, 20), []),
            (local(2026, 12, 26, 17, 59), []),
            (local(2026, 12, 26, 18), ["saturday"]),
            (local(2026, 12, 27, 23, 59), ["saturday"]),
            (local(2026, 12, 28, 0), []),
            (local(2026, 12, 30), []),
        ]
        for now, expected in cases:
            with self.subTest(now=now):
                self.assertEqual(kinds(LAST_WEEK, now), expected)

    def test_gap_reminder_is_hidden_outside_the_window(self):
        self.assertEqual(kinds(local(2026, 11, 1), local(2026, 12, 23)), [])

    def test_article_this_week_hides_reminders(self):
        self.assertEqual(kinds(local(2026, 12, 22), SATURDAY_EVENING), [])
        self.assertEqual(kinds(local(2026, 12, 21, 0), SATURDAY_EVENING), [])

    def test_article_published_during_the_weekend_hides_reminders(self):
        self.assertEqual(
            kinds(local(2026, 12, 26, 20), local(2026, 12, 26, 21)), []
        )

    def test_reminder_returns_the_week_after_an_article(self):
        self.assertEqual(
            kinds(local(2026, 12, 22), local(2027, 1, 2, 18)), ["saturday"]
        )

    def test_gap_threshold(self):
        for days, expected in [(13, None), (14, "2 weeks"), (21, "3 weeks")]:
            with self.subTest(days=days):
                result = compute_reminders(
                    SATURDAY_EVENING - timedelta(days=days), SATURDAY_EVENING
                )
                gaps = [r.message for r in result if r.kind == "gap"]
                self.assertEqual(
                    gaps,
                    [f"Last published {expected} ago."] if expected else [],
                )

    def test_no_posts(self):
        self.assertEqual(compute_reminders(None, SATURDAY_EVENING), [])

    def test_naive_datetime_is_utc(self):
        # 20:00 UTC on Sunday is already Monday in Karachi, so it counts
        # as this week. 18:00 UTC is still Sunday there.
        self.assertEqual(kinds(datetime(2026, 12, 20, 20), SATURDAY_EVENING), [])
        self.assertEqual(
            kinds(datetime(2026, 12, 20, 18), SATURDAY_EVENING), ["saturday"]
        )

    def test_ids_use_the_iso_year(self):
        result = compute_reminders(local(2026, 12, 1), local(2027, 1, 2, 18))
        self.assertEqual(
            [r.id for r in result],
            ["substack-saturday-2026-W53", "substack-gap-2026-W53"],
        )


class LatestSubstackPostTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite://")
        self.addCleanup(self.engine.dispose)
        Base.metadata.create_all(self.engine)
        self.db = Session(self.engine)
        self.addCleanup(self.db.close)

    def add_post(self, id, platform, published_at):
        self.db.add(models.Source(id=id, platform=platform, url=f"source-{id}"))
        self.db.add(
            models.Document(
                id=id,
                source_id=id,
                url=f"post-{id}",
                title="Post",
                raw_text="Text",
                published_at=published_at,
            )
        )
        self.db.commit()

    def test_medium_only_database_has_no_reminders(self):
        self.add_post(
            1, models.SourcePlatform.MEDIUM, datetime(2026, 1, 1, tzinfo=timezone.utc)
        )
        latest = get_latest_substack_published_at(self.db)
        self.assertIsNone(latest)
        self.assertEqual(compute_reminders(latest, SATURDAY_EVENING), [])

    def test_newer_medium_post_is_ignored(self):
        self.add_post(1, models.SourcePlatform.SUBSTACK, datetime(2026, 12, 1))
        self.add_post(2, models.SourcePlatform.MEDIUM, datetime(2026, 12, 25))
        self.assertEqual(
            get_latest_substack_published_at(self.db), datetime(2026, 12, 1)
        )


if __name__ == "__main__":
    unittest.main()
