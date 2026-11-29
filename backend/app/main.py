from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import audio, auth, books, chapters, library, narration, users
from app.core.config import get_settings

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    description="AI-powered audiobook and chapter explanation platform API.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

API_PREFIX = "/api/v1"

app.include_router(auth.router, prefix=API_PREFIX)
app.include_router(users.router, prefix=API_PREFIX)
app.include_router(books.router, prefix=API_PREFIX)
app.include_router(chapters.router, prefix=API_PREFIX)
app.include_router(narration.router, prefix=API_PREFIX)
app.include_router(library.router, prefix=API_PREFIX)
app.include_router(audio.router, prefix=API_PREFIX)


@app.get(f"{API_PREFIX}/health", tags=["Health"])
def health_check() -> dict[str, object]:
    gemini_ready = bool(settings.gemini_api_key) and settings.gemini_api_key not in (
        "your_key_here",
        "your_api_key_here",
        "placeholder",
    )
    return {
        "status": "ok",
        "tts_configured": settings.tts_provider not in ("", "unconfigured"),
        "gemini_configured": gemini_ready,
    }
