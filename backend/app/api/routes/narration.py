from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.connection import get_db
from app.database.models import AudioFile, Book, Chapter, User
from app.schemas.audio import GenerateNarrationRequest, GenerateNarrationResponse
from app.services.storage_service import get_storage_service
from app.services.tts_service import TTSGenerationRequest, get_tts_service

router = APIRouter(prefix="/narration", tags=["Narration"])


@router.post("/generate", response_model=GenerateNarrationResponse)
async def generate_chapter_narration(
    payload: GenerateNarrationRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> GenerateNarrationResponse:
    chapter = (
        db.query(Chapter)
        .join(Book, Chapter.book_id == Book.id)
        .filter(Chapter.id == payload.chapter_id, Book.user_id == current_user.id)
        .first()
    )
    if not chapter:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Chapter not found.",
        )

    if payload.audio_mode == "complete_audiobook":
        source_text = chapter.extracted_text
    else:
        if not chapter.explanation_text:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Generate the AI chapter explanation before requesting explanation audio.",
            )
        source_text = chapter.explanation_text

    tts = get_tts_service()
    mapped_style = tts.map_style(payload.emotion_style)
    result = await tts.synthesize(
        TTSGenerationRequest(
            text=source_text,
            voice_id=payload.voice_id,
            narration_style=mapped_style,  # type: ignore[arg-type]
        )
    )

    storage_key: str | None = None
    if result.status == "completed" and result.audio_bytes:
        storage = get_storage_service()
        storage_key = storage.save_bytes("audio", "mp3", result.audio_bytes)

    audio_record = AudioFile(
        chapter_id=chapter.id,
        audio_mode=payload.audio_mode,
        voice_id=payload.voice_id,
        emotion_style=mapped_style,
        storage_key=storage_key,
        duration=result.duration_seconds,
        processing_status=result.status,
        provider_name=result.provider_name,
    )
    db.add(audio_record)
    db.commit()
    db.refresh(audio_record)

    return GenerateNarrationResponse(
        status=result.status,
        message=result.message,
        audio_url=f"/api/v1/audio/stream/{audio_record.id}" if storage_key else None,
        duration=result.duration_seconds,
    )
