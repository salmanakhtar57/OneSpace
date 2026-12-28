import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.core.current_user import get_current_user_id
from app.database.database import Base, get_db
from app.models.models import ActivityLog, CalendarEvent
from app.routers import activity, calendar

STANDUP = {
    "title": "Standup",
    "start_at": "2026-12-29T10:00:00+05:00",
    "end_at": "2026-12-29T11:00:00+05:00",
}


class ActivityTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine(
            "sqlite://",
            poolclass=StaticPool,
            connect_args={"check_same_thread": False},
        )
        self.addCleanup(self.engine.dispose)
        Base.metadata.create_all(self.engine)

        def get_test_db():
            with Session(self.engine) as db:
                yield db

        self.user_id = "ana"
        app = FastAPI()
        app.include_router(calendar.router)
        app.include_router(activity.router)
        app.dependency_overrides[get_db] = get_test_db
        app.dependency_overrides[get_current_user_id] = lambda: self.user_id
        self.client = TestClient(app, raise_server_exceptions=False)

    def create(self, **values):
        return self.client.post("/calendar/events", json={**STANDUP, **values})

    def activity(self, **params):
        response = self.client.get("/activity", params=params)
        self.assertEqual(response.status_code, 200)
        return response.json()

    def add_rows(self, count):
        """Rows "0", "1", ... where a higher number is newer."""
        start = datetime(2026, 12, 1, tzinfo=timezone.utc)
        with Session(self.engine) as db:
            # Newest first, so the ids do not already give the right order.
            for number in reversed(range(count)):
                db.add(
                    ActivityLog(
                        user_id=self.user_id,
                        kind="event_created",
                        entity_type="calendar_event",
                        title=str(number),
                        summary=str(number),
                        created_at=start + timedelta(minutes=number),
                    )
                )
            db.commit()

    def test_one_row_per_create_update_and_delete(self):
        event_id = self.create().json()["id"]
        self.assertEqual(self.activity()["total"], 1)

        url = f"/calendar/events/{event_id}"
        self.client.patch(url, json={"title": "Sync"})
        self.assertEqual(self.activity()["total"], 2)

        self.client.delete(url)
        result = self.activity()
        self.assertEqual(result["total"], 3)
        self.assertEqual(
            [(item["kind"], item["title"], item["summary"]) for item in result["items"]],
            [
                ("event_deleted", "Sync", 'Deleted "Sync" for Dec 29, 10:00'),
                ("event_updated", "Sync", 'Updated "Sync" for Dec 29, 10:00'),
                ("event_created", "Standup", 'Created "Standup" for Dec 29, 10:00'),
            ],
        )
        self.assertEqual({item["entity_id"] for item in result["items"]}, {event_id})

    def test_all_day_summary_has_no_time(self):
        self.create(all_day=True)

        self.assertEqual(
            self.activity()["items"][0]["summary"], 'Created "Standup" for Dec 29'
        )

    def test_rejected_changes_write_nothing(self):
        url = f"/calendar/events/{self.create().json()['id']}"
        too_early = {"end_at": "2026-12-29T09:00:00+05:00"}

        self.assertEqual(self.create(**too_early).status_code, 422)
        self.assertEqual(self.client.patch(url, json=too_early).status_code, 422)
        self.assertEqual(self.client.delete("/calendar/events/999").status_code, 404)
        self.assertEqual(self.activity()["total"], 1)

    def test_event_and_activity_are_saved_together(self):
        with patch.object(Session, "commit", side_effect=RuntimeError):
            self.assertEqual(self.create().status_code, 500)

        self.assertEqual(self.activity()["total"], 0)
        with Session(self.engine) as db:
            self.assertEqual(db.query(CalendarEvent).count(), 0)

        with patch("app.services.calendar.log_activity", side_effect=RuntimeError):
            self.assertEqual(self.create().status_code, 500)

        with Session(self.engine) as db:
            self.assertEqual(db.query(CalendarEvent).count(), 0)

    def test_newest_first_across_pages(self):
        self.add_rows(25)

        pages = [self.activity(page=page)["items"] for page in (1, 2, 3)]
        self.assertEqual([len(items) for items in pages], [10, 10, 5])
        self.assertEqual(
            [item["title"] for items in pages for item in items],
            [str(number) for number in reversed(range(25))],
        )

    def test_page_counts(self):
        self.assertEqual(
            self.activity(),
            {"items": [], "page": 1, "page_size": 10, "total": 0, "total_pages": 0},
        )

        self.add_rows(10)
        self.assertEqual(self.activity()["total_pages"], 1)
        self.add_rows(1)
        self.assertEqual(self.activity()["total_pages"], 2)
        self.assertEqual(self.activity(page_size=4)["total_pages"], 3)

    def test_page_past_the_end_is_empty(self):
        self.add_rows(3)
        result = self.activity(page=5)

        self.assertEqual(result["items"], [])
        self.assertEqual((result["total"], result["total_pages"]), (3, 1))

    def test_invalid_pages(self):
        for params in ({"page": 0}, {"page_size": 0}, {"page_size": 101}):
            with self.subTest(params):
                response = self.client.get("/activity", params=params)
                self.assertEqual(response.status_code, 422)

    def test_users_only_see_their_own_activity(self):
        self.create(title="Ana's event")

        self.user_id = "ben"
        self.assertEqual(self.activity()["total"], 0)
        self.create(title="Ben's event")
        self.assertEqual([i["title"] for i in self.activity()["items"]], ["Ben's event"])

        self.user_id = "ana"
        self.assertEqual([i["title"] for i in self.activity()["items"]], ["Ana's event"])


if __name__ == "__main__":
    unittest.main()
