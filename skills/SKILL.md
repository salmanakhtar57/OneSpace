---
name: onespace-reminders
description: Add in-app writing reminders (Saturday nudge and "last published N weeks ago") for Substack only to the OneSpace dashboard, using data already in the database. Use when asked to add OneSpace reminders or notifications. Do not touch Medium, scrape anything, or change the existing look.
---

# OneSpace: Substack writing reminders (notifier only)

## Goal

Show a thin dismissible strip at the top of the existing dashboard that nudges the author to write. Two rules, Substack only:

1. Saturday nudge: on Saturday, if no Substack post has been published since Monday of this week.
2. Gap nudge: if the newest Substack post is 14 or more days old, show "Last published N weeks ago".

Everything is computed from the newest Substack `published_at` already stored by the existing RSS sync. There are no new external calls, no new tables or columns, and no new data source.

## Hard rules

- Do not touch Medium: no code, UI, placeholder or endpoint changes for it. The Medium card must render exactly as before.
- Do not change the existing design. Reuse the app's CSS variables, fonts and spacing. No new frontend dependencies.
- Do not call Substack from this feature. No archive endpoint, no scraping, no login cookie. Data comes only from the database.
- Out of scope (do not build): likes/comments counts, Top sort, Notes, comment replies, views, push or email notifications.
- Fail soft: if `/reminders` errors, render nothing. A reminder problem must never break the dashboard.
- Dismissal state lives in the browser only (localStorage wrapped in try/catch). No server-side dismissal storage.

## Step 0: read before editing

Read these first and match their conventions (naming, auth, error style):
- the file that registers routers (`app/core/routing.py`)
- the existing posts/stats router and its schemas
- `app/models/models.py` (the `Document` and `Source` models, `SourcePlatform`)
- `app/core/config.py`
- frontend: `src/api/client.ts`, `src/types/api.ts`, `src/App.tsx`, and the dashboard component that renders the profile banner

Find out how "newest Substack post date" is already computed for `last_published_at` / `days_since_last_post` in the stats endpoint, and reuse that query or helper. Do not write a second, different definition.

## Backend

### Settings (`config.py`)
- `REMINDER_TIMEZONE` default `"Asia/Karachi"`
- `REMINDER_GAP_DAYS` default `14`

Add `tzdata` to requirements (needed for `zoneinfo` on Windows).

### Pure function (easy to test)
Create `app/services/reminders.py` with:

`compute_reminders(latest_published_at, now) -> list[Reminder]`

- `now` is timezone-aware, converted to `REMINDER_TIMEZONE`.
- `latest_published_at` may be None or naive. Treat naive datetimes as UTC, then convert to `REMINDER_TIMEZONE`.
- If `latest_published_at` is None: return `[]`.
- `days_since = (now.date() - latest_local.date()).days`
- ISO week key: `iso = now.isocalendar()`, `week_key = f"{iso.year}-W{iso.week:02d}"`. Always use the ISO year, not the calendar year (Saturday 2027-01-02 is ISO 2026-W53).

Rule 1, Saturday nudge:
- Applies when `now.weekday() == 5` (Saturday) and `latest_local` is before Monday 00:00 of this week (local).
- Reminder: `id = f"substack-saturday-{week_key}"`, `kind = "saturday"`, `message = "The weekend is near, and you haven't published this week's article yet."`

Rule 2, gap nudge:
- Applies when `days_since >= REMINDER_GAP_DAYS`.
- `weeks = days_since // 7`
- Reminder: `id = f"substack-gap-{week_key}"`, `kind = "gap"`, `message = f"Last published {weeks} weeks ago."` (use "1 week" only if weeks == 1; otherwise plural).

Return both when both apply (Saturday first). The id contains the ISO week so a dismissed reminder comes back next week.

Each reminder has: `id`, `kind`, `message`, `days_since_last_post`.

### Endpoint
`GET /reminders` in the router style the project already uses (same auth dependency as the stats/posts routes).

Response:
```json
{"reminders": [{"id": "substack-gap-2026-W53", "kind": "gap", "message": "Last published 3 weeks ago.", "days_since_last_post": 22}]}
```
Register it in `routing.py`. Add the Pydantic schemas next to the existing ones.

Query only Substack documents (`Source.source_platform == SourcePlatform.substack`) for the newest `published_at`. Medium rows must never be counted.

## Frontend

1. `src/types/api.ts`: add `Reminder` (`id`, `kind: "saturday" | "gap"`, `message`, `days_since_last_post`) and `RemindersResponse`.
2. `src/api/client.ts`: add `getReminders()` following the existing fetch helper.
3. New component `ReminderStrip.tsx`:
   - Loads reminders once on mount, filters out ids found in localStorage key `onespace.dismissed_reminders`, and renders nothing if the list is empty or the request fails.
   - Each reminder is a single slim row: a bell icon (use whatever icon approach the app already uses; if none, a small inline SVG), the message, and a dismiss (x) button with `aria-label="Dismiss reminder"`.
   - Style with existing CSS variables: a warm amber-tinted surface with a hairline border and the same corner radius as the other cards. Do not introduce new colors if the app already has a warning or accent variable.
   - Dismiss: add the id to localStorage (try/catch around read and write) and remove it from state. On load, prune stored ids that are not in the current response so the list cannot grow forever.
   - Use `role="status"` on the container.
4. `App.tsx` (or the dashboard component): render `<ReminderStrip />` directly above the profile banner. Change nothing else in the layout.

The Medium card and its component must have no diff.

## Tests and verification

Backend unit tests for `compute_reminders`:
- Saturday with no post since Monday -> saturday reminder
- Saturday with a post on Tuesday this week -> no saturday reminder
- Friday or Sunday -> no saturday reminder
- 13 days since last post -> no gap reminder; 14 days -> gap reminder; 21 days -> "3 weeks"
- No Substack posts -> empty list
- Naive datetime input is treated as UTC
- Saturday 2027-01-02 produces ids with `2026-W53`
- A Medium-only database returns no reminders

Manual checks:
- Temporarily set `REMINDER_GAP_DAYS=1` to see the strip, dismiss it, reload and confirm it stays dismissed.
- Clear localStorage to see it return.
- Stop the backend and confirm the dashboard still loads with no strip and no error.
- Confirm `git diff` shows nothing under the Medium card component.

## Done when
- [ ] `GET /reminders` returns the right reminders for the cases above
- [ ] The strip appears above the banner only when there is something to say
- [ ] Dismissal persists per week and resets the next ISO week
- [ ] No new database columns, no new external requests, no new frontend dependencies
- [ ] Medium untouched and the rest of the dashboard looks identical
- [ ] Unit tests pass

## Open choices (use defaults if not told otherwise)
- Gap threshold: 14 days (`REMINDER_GAP_DAYS`)
- Timezone: Asia/Karachi (`REMINDER_TIMEZONE`)

## Later (not now)
Real notifications (email, Telegram, push) could reuse `compute_reminders` from a scheduled job. Likes/comments, Top and Notes are intentionally left out because they depend on unofficial Substack access that its terms may not allow.
