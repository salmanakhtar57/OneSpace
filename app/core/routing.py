from fastapi import APIRouter

from app.routers import activity, calendar, medium, posts, reminders, stats, suggestions, wheel

api_router = APIRouter()

api_router.include_router(posts.router)
api_router.include_router(medium.router)
api_router.include_router(stats.router)
api_router.include_router(reminders.router)
api_router.include_router(suggestions.router)
api_router.include_router(wheel.router)
api_router.include_router(calendar.router)
api_router.include_router(activity.router)
