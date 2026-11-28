import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.connection import get_db
from app.database.models import Book, Chapter, User
from app.schemas.audio import GenerateExplanationRequest
from app.schemas.books import AudioFileOut, ChapterOut
from app.services.explanation_service import ExplanationService

router = APIRouter(prefix="/chapters", tags=["Chapters"])


@router.post("/{chapter_id}/explain", response_model=ChapterOut)
async def explain_chapter(
    chapter_id: uuid.UUID,
    payload: GenerateExplanationRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ChapterOut:
    chapter = (
        db.query(Chapter)
        .join(Book, Chapter.book_id == Book.id)
        .filter(
            Chapter.id == chapter_id,
            Book.id == payload.book_id,
            Book.user_id == current_user.id,
        )
        .first()
    )
    if not chapter:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Chapter not found.",
        )

    service = ExplanationService()
    updated = await service.explain_chapter(db=db, book=chapter.book, chapter=chapter)

    return ChapterOut(
        id=updated.id,
        book_id=updated.book_id,
        chapter_number=updated.chapter_number,
        title=updated.title,
        extracted_text=updated.extracted_text,
        explanation_text=updated.explanation_text,
        processing_status=updated.processing_status,
        word_count=len(updated.extracted_text.split()),
        audio_files=[
            AudioFileOut(
                id=af.id,
                chapter_id=af.chapter_id,
                audio_mode=af.audio_mode,  # type: ignore[arg-type]
                voice_id=af.voice_id,
                emotion_style=af.emotion_style,
                storage_key=af.storage_key,
                audio_url=f"/api/v1/audio/stream/{af.id}" if af.storage_key else None,
                duration=af.duration,
                processing_status=af.processing_status,
                provider_name=af.provider_name,
            )
            for af in updated.audio_files
        ],
    )
