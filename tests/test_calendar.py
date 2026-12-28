import unittest
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.database.database import Base, get_db
from app.models.models import CalendarEvent
from app.routers import calendar
from app.services.calendar_stats import (
    compute_free_today,
    compute_up_next,
    compute_week,
    compute_writing_month,
)

KARACHI = ZoneInfo("Asia/Karachi")
TUESDAY = date(2026, 12, 29)


def at(hour, minute=0, day=TUESDAY):
    local = datetime(day.year, day.month, day.day, hour, minute, tzinfo=KARACHI)
    return local.astimezone(timezone.utc)


def event(start, end, title="Event", all_day=False, is_writing=False):
    return CalendarEvent(
        title=title, start_at=start, end_at=end, all_day=all_day, is_writing=is_writing
    )


def all_day(day):
    return event(at(0, day=day), at(0, day=day + timedelta(days=1)), all_day=True)


class WeekTests(unittest.TestCase):
    def test_overlapping_events_are_not_counted_twice(self):
        week = compute_week([event(at(9), at(11)), event(at(10), at(12))], TUESDAY)

        self.assertEqual(week["events"], 2)
        self.assertEqual(week["booked_hours"], 3.0)

    def test_all_day_events_count_as_events_only(self):
        week = compute_week([all_day(TUESDAY)], TUESDAY)

        self.assertEqual((week["events"], week["booked_hours"]), (1, 0.0))

    def test_week_starts_on_monday(self):
        sunday = date(2027, 1, 3)
        events = [
            event(at(23, day=date(2026, 12, 27)), at(23, 30, date(2026, 12, 27))),
            event(at(0, day=date(2026, 12, 28)), at(1, day=date(2026, 12, 28))),
            event(at(22, day=sunday), at(23, 30, sunday)),
        ]
        week = compute_week(events, sunday)

        self.assertEqual(week["start"], date(2026, 12, 28))
        self.assertEqual(week["events"], 2)
        self.assertEqual(week["hours_per_day"], [1.0, 0, 0, 0, 0, 0, 1.5])


class WritingMonthTests(unittest.TestCase):
    def test_months_are_local(self):
        # 02:00 on 1 January in Karachi is still 31 December in UTC.
        new_year = date(2027, 1, 1)
        events = [event(at(2, day=new_year), at(4, day=new_year), is_writing=True)]

        self.assertEqual(
            compute_writing_month(events, new_year), {"hours": 2.0, "blocks": 1}
        )
        self.assertEqual(
            compute_writing_month(events, TUESDAY), {"hours": 0, "blocks": 0}
        )


class UpNextTests(unittest.TestCase):
    def test_next_three_in_order(self):
        events = [
            event(at(hour), at(hour + 1), title=str(hour)) for hour in (17, 9, 15, 14, 16)
        ]

        titles = [item.title for item in compute_up_next(events, at(12))]
        self.assertEqual(titles, ["14", "15", "16"])

    def test_all_day_event_today_counts(self):
        events = [all_day(TUESDAY), all_day(TUESDAY - timedelta(days=1))]

        self.assertEqual(compute_up_next(events, at(12)), [events[0]])


class FreeTodayTests(unittest.TestCase):
    # Day window: 09:00 to 18:00.
    EVENTS = [event(at(10), at(11)), event(at(14), at(16)), event(at(17), at(20))]

    def test_through_the_day(self):
        cases = {
            "before": (at(7), 60 + 180 + 60, 180),
            "during": (at(12, 30), 90 + 60, 90),
            "inside an event": (at(15), 60, 60),
            "after": (at(19), 0, 0),
        }
        for name, (now, free, longest) in cases.items():
            with self.subTest(name):
                self.assertEqual(
                    compute_free_today(self.EVENTS, now),
                    {"free_minutes": free, "longest_gap_minutes": longest},
                )


class EndpointTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine(
            "sqlite://",
            poolclass=StaticPool,
            connect_args={"check_same_thread": False},
        )
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)

        def get_test_db():
            with Session(engine) as db:
                yield db

        app = FastAPI()
        app.include_router(calendar.router)
        app.dependency_overrides[get_db] = get_test_db
        self.client = TestClient(app)

    def create(self, start="2026-12-29T10:00:00+05:00", end="2026-12-29T11:00:00+05:00", **values):
        body = {"title": "Standup", "start_at": start, "end_at": end, **values}
        return self.client.post("/calendar/events", json=body)

    def list(self, start, end):
        return self.client.get("/calendar/events", params={"start": start, "end": end})

    def test_create_edit_and_delete(self):
        created = self.create(title="  Standup  ")
        self.assertEqual(created.status_code, 201)
        self.assertEqual(created.json()["title"], "Standup")
        self.assertEqual(created.json()["start_at"], "2026-12-29T05:00:00Z")

        url = f"/calendar/events/{created.json()['id']}"
        edited = self.client.patch(url, json={"title": "Sync"})
        self.assertEqual(edited.json()["title"], "Sync")
        self.assertEqual(edited.json()["start_at"], "2026-12-29T05:00:00Z")

        self.assertEqual(self.client.delete(url).status_code, 204)
        self.assertEqual(self.client.delete(url).status_code, 404)
        self.assertEqual(self.client.patch(url, json={}).status_code, 404)

    def test_color(self):
        self.assertIsNone(self.create().json()["color"])

        created = self.create(color="#D50000").json()
        self.assertEqual(created["color"], "#d50000")

        url = f"/calendar/events/{created['id']}"
        kept = self.client.patch(url, json={"title": "Sync"}).json()
        self.assertEqual(kept["color"], "#d50000")
        cleared = self.client.patch(url, json={"color": None}).json()
        self.assertIsNone(cleared["color"])

    def test_list_returns_overlapping_events_in_order(self):
        self.create(title="Later", start="2026-12-29T15:00:00+05:00", end="2026-12-29T16:00:00+05:00")
        self.create(title="Sooner")
        self.create(title="Outside", start="2026-12-30T10:00:00+05:00", end="2026-12-30T11:00:00+05:00")

        found = self.list("2026-12-29T10:30:00+05:00", "2026-12-30T00:00:00+05:00")
        self.assertEqual([item["title"] for item in found.json()], ["Sooner", "Later"])

    def test_all_day_events_cover_whole_local_days(self):
        created = self.create(end="2026-12-30T09:00:00+05:00", all_day=True).json()

        self.assertEqual(created["start_at"], "2026-12-28T19:00:00Z")
        self.assertEqual(created["end_at"], "2026-12-30T19:00:00Z")

    def test_invalid_events(self):
        cases = {
            "end before start": {"end": "2026-12-29T09:00:00+05:00"},
            "timed over two days": {"end": "2026-12-30T09:00:00+05:00"},
            "blank title": {"title": "   "},
            "long title": {"title": "a" * 121},
            "color name": {"color": "red"},
            "short color": {"color": "#d00"},
            "no timezone": {"start": "2026-12-29T10:00:00"},
        }
        for name, values in cases.items():
            with self.subTest(name):
                self.assertEqual(self.create(**values).status_code, 422)

        url = f"/calendar/events/{self.create().json()['id']}"
        for body in ({"end_at": "2026-12-29T09:00:00+05:00"}, {"title": None}):
            with self.subTest(body):
                self.assertEqual(self.client.patch(url, json=body).status_code, 422)

    def test_range_limit(self):
        start = "2026-01-01T00:00:00Z"
        self.assertEqual(self.list(start, "2026-04-11T00:00:00Z").status_code, 200)
        self.assertEqual(self.list(start, "2026-04-11T00:01:00Z").status_code, 422)
        self.assertEqual(self.list(start, start).status_code, 422)

    def test_stats(self):
        self.create()
        stats = self.client.get("/calendar/stats", params={"week_of": "2026-12-31"})

        self.assertEqual(stats.status_code, 200)
        self.assertEqual(
            stats.json()["week"],
            {
                "start": "2026-12-28",
                "events": 1,
                "booked_hours": 1.0,
                "hours_per_day": [0, 1.0, 0, 0, 0, 0, 0],
            },
        )


if __name__ == "__main__":
    unittest.main()
