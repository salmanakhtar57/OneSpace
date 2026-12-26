import unittest
from datetime import date

from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.database.database import Base
from app.models import models
from app.services.wheel import build_periods, get_period, get_wheel, save_score

TODAY = date(2026, 12, 27)  # Sunday


class GetPeriodTests(unittest.TestCase):
    def test_each_range(self):
        cases = {
            "weekly": (date(2026, 12, 21), date(2026, 12, 27)),
            "monthly": (date(2026, 12, 1), date(2026, 12, 31)),
            "quarterly": (date(2026, 10, 1), date(2026, 12, 31)),
            "five_months": (date(2026, 11, 1), date(2027, 3, 31)),
        }
        for range_, expected in cases.items():
            with self.subTest(range_):
                self.assertEqual(get_period(TODAY, range_), expected)

    def test_five_months_across_years(self):
        self.assertEqual(
            get_period(date(2027, 3, 31), "five_months")[0], date(2026, 11, 1)
        )
        self.assertEqual(
            get_period(date(2027, 4, 1), "five_months")[0], date(2027, 4, 1)
        )


class BuildPeriodsTests(unittest.TestCase):
    def test_current_period_is_always_included(self):
        periods = build_periods([], "weekly", TODAY)

        self.assertEqual(len(periods), 1)
        self.assertEqual(periods[0].scores, {})

    def test_same_scores_in_every_range(self):
        entries = [
            (date(2026, 12, 22), "body", 6),
            (date(2026, 12, 15), "body", 4),
            (date(2026, 12, 15), "mind", 7),
        ]

        weekly = build_periods(entries, "weekly", TODAY)
        self.assertEqual(
            [period.scores for period in weekly],
            [{"body": 6}, {"body": 4, "mind": 7}],
        )

        # A month keeps the latest score of each area.
        monthly = build_periods(entries, "monthly", TODAY)
        self.assertEqual([p.scores for p in monthly], [{"body": 6, "mind": 7}])


class SaveScoreTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        self.db = Session(engine)
        self.addCleanup(self.db.close)

    def test_add_change_and_remove(self):
        save_score(self.db, "body", 5, TODAY)
        save_score(self.db, "body", 8, TODAY)
        self.assertEqual(self.db.query(models.WheelScore).count(), 1)
        self.assertEqual(
            get_wheel(self.db, "weekly", TODAY)["today_scores"], {"body": 8}
        )

        save_score(self.db, "body", None, TODAY)
        self.assertEqual(self.db.query(models.WheelScore).count(), 0)


if __name__ == "__main__":
    unittest.main()
