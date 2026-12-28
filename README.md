# OneSpace

A personal dashboard that brings my stats, tracking and activity from different platforms into one space.

OneSpace currently supports **Substack** and **Medium**: it collects my posts from both, shows my publishing stats, and uses AI to suggest what to write next. More sources will be added over time.

![OneSpace dashboard](docs/images/dashboard.png)

## Features

- **Substack and Medium in one view.** Latest posts from both platforms, with a "See all" view and one-click sync.
- **Automatic sync.** Substack posts are fetched when the server starts and again every 24 hours (configurable).
- **Writing ideas.** For each platform, an LLM reads your recent posts, summarizes what you have been writing about, and suggests three specific article ideas. Ideas are cached and regenerated when new posts arrive, or on demand.
- **Publishing stats.** Post counts per platform, the date you last published, and how many days ago that was.
- **Wheel of life.** Score nine areas of your life from 1 to 10 by clicking a wheel, and follow your progress by week, month, quarter or five months.
- **Calendar.** Plan your own events, each in its own color, in month, week and day views, with booked hours, writing time and free time worked out for you, plus a list of your recent activity. Google Calendar is not connected yet.
- **Weekend reminders.** From Saturday evening until Sunday night, the dashboard reminds you to write if you haven't published on Substack that week.
- **Light, dark and system themes.**

## How it works

1. The backend reads the public RSS feeds of your Substack publication and Medium profile.
2. New posts are stored in PostgreSQL. Posts already saved are skipped, so syncing repeatedly never creates duplicates.
3. When new posts arrive, the most recent ones are sent to an LLM through [OpenRouter](https://openrouter.ai), which returns a short summary and three article ideas. The result is saved, so the dashboard loads it without calling the AI again.
4. The React frontend reads everything through a small REST API.

## Tech stack

| Area | Technologies |
|---|---|
| Backend | Python, FastAPI, SQLAlchemy, APScheduler |
| Frontend | React 18, TypeScript, Vite |
| Database | PostgreSQL |
| AI | OpenRouter (any chat model) |
| Feeds | feedparser, BeautifulSoup, httpx |

## Getting started

### Prerequisites

- Python 3.11+
- Node.js 18+
- PostgreSQL, with an empty database created (default name: `life_knowledge_os`)
- An [OpenRouter API key](https://openrouter.ai/keys)

### 1. Backend

```bash
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # macOS / Linux

pip install -r requirements.txt
cp .env.example .env           # then fill in the values (see Configuration)

python -m app.main
```

The API runs at `http://localhost:8000`, with interactive docs at `http://localhost:8000/docs`. Tables are created automatically on first start.

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env           # sets VITE_API_URL=http://localhost:8000
npm run dev
```

Open the URL Vite prints, usually `http://localhost:5173`.

## Configuration

Set these in the `.env` file in the project root:

| Variable | Required | Description |
|---|---|---|
| `OPENROUTER_API_KEY` | Yes | Used to generate writing ideas |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_DB` | Yes | Database connection |
| `SUBSTACK_URL` | Yes | Your publication, e.g. `https://yourname.substack.com` |
| `MEDIUM_URL` | Yes | Your profile, e.g. `https://medium.com/@yourname` |
| `CHAT_MODEL` | No | OpenRouter model ID (default `~openai/gpt-sol-latest`) |
| `SUBSTACK_SYNC_INTERVAL_HOURS` | No | How often Substack syncs automatically (default `24`) |
| `REMINDER_TIMEZONE` | No | Timezone for weekend reminders, wheel of life dates and the calendar (default `Asia/Karachi`) |
| `REMINDER_START_HOUR` | No | Hour on Saturday when reminders start, 0-23 (default `18`) |
| `REMINDER_GAP_DAYS` | No | Days without a post before "Last published N weeks ago" also shows (default `14`) |
| `CALENDAR_DAY_START`, `CALENDAR_DAY_END` | No | Hours that "Free today" looks at (default `09:00` to `18:00`) |
| `MIN_ARTICLE_CHARS` | No | Posts shorter than this are skipped (default `200`) |

If you change `REMINDER_TIMEZONE`, set `VITE_APP_TIMEZONE` in `frontend/.env` to the same value, so the calendar shows the right times.

## API

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/posts/latest` | Latest 3 Substack posts |
| `GET` | `/posts` | All Substack posts |
| `POST` | `/posts/sync` | Fetch new Substack posts |
| `GET` | `/medium/posts/latest` | Latest Medium posts |
| `GET` | `/medium/posts` | All Medium posts |
| `POST` | `/medium/sync` | Fetch new Medium posts |
| `GET` | `/substack/writing-ideas` | Cached Substack writing ideas |
| `POST` | `/substack/writing-ideas/refresh` | Regenerate Substack writing ideas |
| `GET` | `/medium/writing-ideas` | Cached Medium writing ideas |
| `POST` | `/medium/writing-ideas/refresh` | Regenerate Medium writing ideas |
| `GET` | `/stats` | Post counts and last-published date |
| `GET` | `/reminders` | Active Substack writing reminders |
| `GET` | `/wheel?range=weekly` | Wheel of life scores by period (`weekly`, `monthly`, `quarterly` or `five_months`) |
| `PUT` | `/wheel/scores/{area}` | Set today's score for one area |
| `GET` | `/calendar/events?start=...&end=...` | Events in a range of up to 100 days |
| `POST` | `/calendar/events` | Create an event |
| `PATCH` | `/calendar/events/{id}` | Change an event |
| `DELETE` | `/calendar/events/{id}` | Delete an event |
| `GET` | `/calendar/stats` | This week, up next, writing time and free time |
| `GET` | `/activity?page=1&page_size=10` | Recent activity, newest first |
| `GET` | `/health` | Health check |

## Project structure

```text
OneSpace/
├── app/
│   ├── core/          # Settings and router registration
│   ├── database/      # Engine and session
│   ├── models/        # Sources, posts, writing ideas, wheel scores, calendar events, activity
│   ├── routers/       # API endpoints
│   ├── schemas/       # Request and response models
│   ├── services/      # Feed fetching, sync, scheduler, AI writing ideas
│   └── main.py        # App entry point
├── frontend/
│   └── src/
│       ├── api/       # API client
│       ├── components/
│       ├── styles/
│       └── types/
├── docs/images/
├── .env.example
└── requirements.txt
```

## Roadmap

- Add stats and tracking from sources beyond Substack and Medium
- Integrate Substack Notes
- Scheduled sync for Medium
- More insights from writing history
