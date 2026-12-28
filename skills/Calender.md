---
name: noteway-calendar
description: Add an in-app Calendar screen to OneSpace/Noteway (month, week and day views, event create/edit/delete, a stats column) with Google Calendar shown only as "Coming soon". Use when asked to build the Calendar module. Do not touch the Social page, change colors, or add Google integration.
---

# OneSpace: Calendar module (in-app only)

## Goal

Add one new screen, `/calendar`, where the user schedules their own events inside the app. Beside the calendar there is a stats column. Google Calendar appears only as a "Coming soon" card. Nothing is sent to or read from Google.

Reference sketch: the user will provide an image of this screen. Follow it for layout and match the app's existing look. The layout spec below describes the same screen in words.

## Hard rules

- Do not change the Social page (Substack/Medium) or any of its components. Do not change Medium or Substack code at all.
- Do not change existing colors, fonts, spacing or components. Reuse the app's existing CSS variables and components. The hex values in this file are only a fallback for when no matching variable exists.
- No new frontend dependencies: no calendar library, no date library. Use native `Date` and `Intl`.
- No Google integration: no OAuth, no Google client libraries, no network calls to Google. The Google card is a static "Coming soon" card with no button that starts a sign-in.
- Fail soft: if the stats request fails, the calendar still works and the stats column shows a quiet "Stats unavailable" message.
- New table only. Do not alter existing tables.

## Step 0: read before editing

Read and follow the conventions of:
- `app/core/routing.py` (how routers are registered)
- `app/models/models.py` (model style, and how rows are tied to a user, if the app has auth)
- `app/database/database.py`, `app/core/config.py`
- an existing router + schema file (auth dependency, error style)
- frontend: `src/App.tsx` (routing), `src/api/client.ts`, `src/types/api.ts`, the existing header component, and the existing "Back to OneSpace" bar if the Social page already has one

If a OneSpace Home page and router already exist, use them. If they do not exist, only add the `/calendar` route and tell the user that Home is still to be added. Do not build Home in this task.

## Backend

### Model: `calendar_events` (new table, created by `create_all`)

| Column | Type | Notes |
|---|---|---|
| id | int PK | |
| user_id | FK | only if other models are tied to a user; match their pattern |
| title | str(120) | required, trimmed, not empty |
| notes | text | optional |
| start_at | timestamptz | stored in UTC |
| end_at | timestamptz | must be after start_at |
| all_day | bool | default false |
| is_writing | bool | default false; counts toward "writing time" |
| external_source | str, nullable | unused now; reserved for a future Google sync |
| external_id | str, nullable | unused now |
| created_at, updated_at | timestamptz | |

Do not add anything else for Google. The two nullable columns are the only preparation.

### Settings (`config.py`)
- Reuse the existing app/reminder timezone setting if there is one (default `Asia/Karachi`); otherwise add `APP_TIMEZONE`.
- `CALENDAR_DAY_START` default `"09:00"`, `CALENDAR_DAY_END` default `"18:00"` (used for "free today").
- `tzdata` must be in requirements (Windows).

### Endpoints (router `calendar`, same auth dependency as other routers; registered in `routing.py`)

- `GET /calendar/events?start=<ISO>&end=<ISO>`: events overlapping the range, ordered by start. Reject ranges longer than 100 days (422).
- `POST /calendar/events`
- `PATCH /calendar/events/{id}`
- `DELETE /calendar/events/{id}` (204)
- `GET /calendar/stats?week_of=YYYY-MM-DD` (default: today in the app timezone)

All of them only touch the current user's events (404 for someone else's id).

Validation:
- `end_at > start_at`.
- Timed events must start and end on the same local day. Multi-day events are allowed only with `all_day = true`.
- Title 1 to 120 characters.
- Overlapping events are allowed.

### Stats response

```json
{
  "week": {"start": "2026-12-28", "events": 6, "booked_hours": 9.5,
           "hours_per_day": [3.0, 5.5, 1.5, 3.5, 2.0, 0.5, 0.0]},
  "up_next": [{"id": 1, "title": "Standup", "start_at": "...", "all_day": false}],
  "writing_month": {"hours": 8.0, "blocks": 3},
  "free_today": {"free_minutes": 210, "longest_gap_minutes": 120}
}
```

Rules (put them in a pure module, `app/services/calendar_stats.py`, so they are unit-testable):
- The week is Monday to Sunday in the app timezone. `hours_per_day` has 7 numbers, Monday first.
- Booked hours use timed events only (all-day events are not counted) and merge overlapping intervals so overlaps are not double counted. Round to 1 decimal.
- `events` counts all events in the week, including all-day ones.
- `up_next`: the next 3 events starting at or after now (all-day events for today count), ordered by start.
- `writing_month`: events with `is_writing = true` in the current local month; hours of the merged timed intervals and the number of events (blocks).
- `free_today`: window = `CALENDAR_DAY_START` to `CALENDAR_DAY_END` today. Start counting from `max(now, window start)`; if now is past the window end, return 0. Subtract the merged timed events clipped to the window. `longest_gap_minutes` is the longest free stretch.
- Day and week boundaries are local-time boundaries, not UTC.

## Frontend

New route `/calendar`. Everything below uses the app's existing styling.

### Layout (top to bottom)

1. The existing OneSpace header (logo, title, theme button), unchanged.
2. A slim back bar: arrow icon, "Back to OneSpace", a "/" separator, then "Calendar" in medium weight. The arrow and "Back to OneSpace" link to `/`. Reuse the Social page's back bar component if it exists; otherwise create it. Do not edit the Social page to do this.
3. Toolbar row:
   - Left: previous arrow, month and year ("December 2026"), next arrow.
   - A Month | Week | Day segmented control (Month is the default).
   - Right: a legend chip "In-app" with a periwinkle dot; a muted "Google" chip with the label "Soon"; and a primary "+ New event" button.
4. Main area, two columns: the calendar on the left (flexible width) and a stats column on the right (about 200px). Below about 900px width the stats column moves under the calendar.
5. A bottom row of three small cards: Google Calendar ("Coming soon"), Writing time this month, Free today.

### Calendar

- Month view: Monday-first 7-column grid, weekday labels above, rounded cells on the page-card surface, days from the adjacent months shown dimmed, today highlighted with the accent border.
- Each event is a small chip: left accent bar and tinted background in the in-app color, title on one line with ellipsis, start time prefix for timed events. Show at most 2 chips per cell, then "+N more", which opens that day in Day view.
- Clicking an empty cell opens the New event form with that date filled in. Clicking an event opens it for editing.
- Week view: 7 columns with an hour grid (06:00 to 22:00 visible, scrollable), events as positioned blocks, all-day events in a strip at the top.
- Day view: a single-column timeline of that day, all-day events at the top.
- Narrow screens: Month cells show only a dot per event; tapping a day opens Day view.

### Event form (modal or side panel, whichever the app already uses)

Fields: Title, Date, Start time, End time, All day (checkbox), Counts as writing time (checkbox), Notes. Buttons: Save, Cancel, and Delete when editing (ask for confirmation). Show inline validation errors ("End must be after start", "Title is required"). Esc closes it, focus starts in Title, every input has a label.

### Stats column (right)

Three stacked cards in the same style as the other cards:
- "This week": events count and booked hours, two numbers side by side.
- "Hours per day": 7 small bars (M T W T F S S), height relative to the largest day.
- "Up next": up to 3 rows, each with a color dot, the title and the time (or weekday if not today).

### Bottom row cards

- Google Calendar: muted Google icon, the text "Google Calendar" and "Coming soon". No button, no link, nothing to click.
- Writing time this month: "8h in 3 blocks".
- Free today: "3h 30m, longest 2h".

### Colors (use the app's existing variables first)

| Use | Value if no variable exists |
|---|---|
| Page background | `#101421` |
| Cards | `#212b4d` to `#242e50` (slight horizontal gradient, as the banner) |
| Card border | `#303c69` |
| Calendar cell background | a step darker than the card, about `#1a2342` |
| Raised controls | `#202741` |
| Primary text | `#f2f4ff` |
| Muted text | primary text at about 62% opacity |
| In-app event accent | `#8da2ff` (chip background at about 22% opacity, left bar solid) |
| Google (reserved, used only for the muted icon) | `#5fc4a8` |

### Data and wiring

- `src/types/api.ts`: add `CalendarEvent`, `CalendarEventInput`, `CalendarStats`.
- `src/api/client.ts`: add `getEvents(start, end)`, `createEvent`, `updateEvent`, `deleteEvent`, `getCalendarStats(weekOf?)` using the existing fetch helper.
- Fetch events for the visible range only (the month grid including adjacent days, or the week/day). Refresh events and stats after any create, edit or delete.
- Send ISO datetimes with the proper offset; display in the app timezone.

### Home link (only if Home already exists)

In the Calendar group on Home, make the "This week" row live (link to `/calendar`, subtitle like "6 events this week") and leave "Publishing schedule" and "Tasks and habits" as "Soon". Change nothing else on Home.

### Optional, only if the reminders feature exists

On the upcoming Saturday, if there is no `is_writing` event in the current week, show a dashed "Write block" chip. Clicking it opens New event prefilled with Saturday 10:00 to 12:00 and "Counts as writing time" ticked. It is only a suggestion and is not stored until the user saves. Skip this entirely if the reminders feature is not present.

## Tests and verification

Backend unit tests (stats module and endpoints):
- Overlapping events are merged, not double counted, in booked hours.
- All-day events are excluded from booked hours but included in the event count.
- An event at 02:00 on 1 Jan local time (21:00 UTC on 31 Dec) lands in the January bucket, not December.
- The week starts on Monday; `hours_per_day` has 7 values.
- `up_next` skips past events and returns at most 3 in order.
- `free_today`: before the window, during it, and after it; longest gap is correct.
- Validation: end before start (422), multi-day timed event (422), range over 100 days (422).
- A user cannot read, edit or delete another user's event.

Frontend checks:
- Month navigation, today highlight, Monday-first columns, adjacent-month days dimmed.
- Create, edit and delete an event; the chip, week stats and Up next update.
- Esc closes the form; validation messages appear.
- Stop the backend stats call: the calendar still renders.
- The Google card has nothing clickable.
- `git diff` shows no changes under the Social page or any Medium/Substack component.

## Done when
- [ ] `/calendar` shows the layout above with the existing look and no color changes
- [ ] Events can be created, edited and deleted, and persist after reload
- [ ] Month, Week and Day views work
- [ ] The stats column and bottom cards show correct numbers
- [ ] Google appears only as "Coming soon", with no Google code or calls
- [ ] The Social page and Medium/Substack code are untouched
- [ ] Unit tests pass

## Later (not now)
Read-only Google Calendar sync first, then two-way. The nullable `external_source` and `external_id` columns are there for that. Day and Week polish, recurring events and reminders-before-events can also come later.
