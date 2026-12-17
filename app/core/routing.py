from fastapi import APIRouter

from app.routers import medium, posts, stats, suggestions

api_router = APIRouter()

api_router.include_router(posts.router)
api_router.include_router(medium.router)
api_router.include_router(stats.router)
api_router.include_router(suggestions.router)
