"""All app settings in one place. Values come from environment variables
(loaded from .env); every setting except OPENROUTER_API_KEY has a default."""

import os
from datetime import time

from dotenv import find_dotenv, load_dotenv
from sqlalchemy.engine import URL

load_dotenv(find_dotenv())

# OpenRouter (used to generate writing ideas)
OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY", "")
CHAT_MODEL = os.getenv("CHAT_MODEL", "~openai/gpt-sol-latest")
CHAT_MAX_TOKENS = int(os.getenv("CHAT_MAX_TOKENS", "1500"))
AI_REQUEST_TIMEOUT_SECONDS = float(os.getenv("AI_REQUEST_TIMEOUT_SECONDS", "60"))

# PostgreSQL. Built with URL.create so a password containing @, : or / needs
# no escaping.
POSTGRES_USER = os.getenv("POSTGRES_USER", "postgres")
POSTGRES_PASSWORD = os.getenv("POSTGRES_PASSWORD", "")
POSTGRES_HOST = os.getenv("POSTGRES_HOST", "localhost")
POSTGRES_PORT = int(os.getenv("POSTGRES_PORT", "5432"))
POSTGRES_DB = os.getenv("POSTGRES_DB", "life_knowledge_os")
DATABASE_URL = URL.create(
    "postgresql+psycopg",
    username=POSTGRES_USER,
    password=POSTGRES_PASSWORD,
    host=POSTGRES_HOST,
    port=POSTGRES_PORT,
    database=POSTGRES_DB,
)

# Web
CORS_ORIGIN_REGEX = os.getenv("CORS_ORIGIN_REGEX", r"http://(localhost|127\.0\.0\.1):\d+")

# External sources (Substack, Medium)
FETCH_TIMEOUT_SECONDS = float(os.getenv("FETCH_TIMEOUT_SECONDS", "20"))
# Posts with less text than this are skipped (empty posts, bare paywall stubs).
MIN_ARTICLE_CHARS = int(os.getenv("MIN_ARTICLE_CHARS", "200"))

# Substack
SUBSTACK_URL = os.getenv("SUBSTACK_URL", "").strip()
SUBSTACK_SYNC_INTERVAL_HOURS = int(os.getenv("SUBSTACK_SYNC_INTERVAL_HOURS", "24"))

# Substack writing reminders, shown from Saturday evening until Sunday night
REMINDER_TIMEZONE = os.getenv("REMINDER_TIMEZONE", "Asia/Karachi")
# Hour (0-23) on Saturday when reminders start.
REMINDER_START_HOUR = int(os.getenv("REMINDER_START_HOUR", "18"))
# Also show "Last published N weeks ago" after this many days without a post.
REMINDER_GAP_DAYS = int(os.getenv("REMINDER_GAP_DAYS", "14"))

# Calendar: the part of the day (HH:MM) that "free today" looks at
CALENDAR_DAY_START = time.fromisoformat(os.getenv("CALENDAR_DAY_START", "09:00"))
CALENDAR_DAY_END = time.fromisoformat(os.getenv("CALENDAR_DAY_END", "18:00"))

# Medium
MEDIUM_URL = os.getenv("MEDIUM_URL", "").strip()
