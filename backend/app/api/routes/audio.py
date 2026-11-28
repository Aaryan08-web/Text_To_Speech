import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.connection import get_db
from app.database.models import AudioFile, Book, Chapter, ListeningProgress, User
from app.schemas.audio import ListeningProgressOut, ListeningProgressUpdate
from app.services.storage_service import get_storage_service

router = APIRouter(prefix="/audio", tags=["Audio"])


@router.get("/stream/{audio_id}")
def stream_audio(
    audio_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> FileResponse:
    audio_file = (
        db.query(AudioFile)
        .join(Chapter, AudioFile.chapter_id == Chapter.id)
        .join(Book, Chapter.book_id == Book.id)
        .filter(AudioFile.id == audio_id, Book.user_id == current_user.id)
        .first()
    )
    if not audio_file or not audio_file.storage_key:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Audio file not found or not yet generated.",
        )

    storage = get_storage_service()
    path = storage.resolve_path(audio_file.storage_key)
    if not path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Audio asset missing from storage.",
        )

    return FileResponse(path, media_type="audio/mpeg")


@router.put("/progress", response_model=ListeningProgressOut)
def save_progress(
    payload: ListeningProgressUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ListeningProgressOut:
    book = (
        db.query(Book)
        .filter(Book.id == payload.book_id, Book.user_id == current_user.id)
        .first()
    )
    if not book:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found.")

    record = (
        db.query(ListeningProgress)
        .filter(
            ListeningProgress.user_id == current_user.id,
            ListeningProgress.book_id == payload.book_id,
            ListeningProgress.chapter_id == payload.chapter_id,
            ListeningProgress.audio_mode == payload.audio_mode,
        )
        .first()
    )
    if not record:
        record = ListeningProgress(
            user_id=current_user.id,
            book_id=payload.book_id,
            chapter_id=payload.chapter_id,
            audio_mode=payload.audio_mode,
            current_position=payload.current_position,
            completed=payload.completed,
        )
        db.add(record)
    else:
        record.current_position = payload.current_position
        record.completed = payload.completed

    db.commit()
    db.refresh(record)
    return ListeningProgressOut.model_validate(record)
