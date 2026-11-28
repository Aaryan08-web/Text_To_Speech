from pathlib import Path
from typing import Literal, Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, get_owned_book
from app.database.connection import get_db
from app.database.models import Book, Chapter, User
from app.schemas.books import AudioFileOut, BookOut, ChapterOut
from app.services.chapter_detector import detect_chapters
from app.services.document_processor import validate_and_extract_document
from app.services.storage_service import get_storage_service

router = APIRouter(prefix="/books", tags=["Books"])


def serialize_book(book: Book, include_chapters: bool = False) -> BookOut:
    chapters_out: list[ChapterOut] = []
    if include_chapters:
        for ch in book.chapters:
            audio_out = [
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
                for af in ch.audio_files
            ]
            chapters_out.append(
                ChapterOut(
                    id=ch.id,
                    book_id=ch.book_id,
                    chapter_number=ch.chapter_number,
                    title=ch.title,
                    extracted_text=ch.extracted_text,
                    explanation_text=ch.explanation_text,
                    processing_status=ch.processing_status,
                    word_count=len(ch.extracted_text.split()),
                    audio_files=audio_out,
                )
            )

    return BookOut(
        id=book.id,
        user_id=book.user_id,
        title=book.title,
        author=book.author,
        original_filename=book.original_filename,
        mime_type=book.mime_type,
        storage_key=book.storage_key,
        processing_status=book.processing_status,
        chapter_count=len(book.chapters),
        default_mode=book.default_mode,  # type: ignore[arg-type]
        created_at=book.created_at,
        updated_at=book.updated_at,
        chapters=chapters_out,
    )


@router.post("/upload", response_model=BookOut, status_code=status.HTTP_201_CREATED)
async def upload_book(
    file: UploadFile = File(...),
    title: Optional[str] = Form(default=None),
    author: Optional[str] = Form(default=None),
    default_mode: Literal["complete_audiobook", "ai_explanation"] = Form(default="complete_audiobook"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookOut:
    extracted = await validate_and_extract_document(file)
    storage = get_storage_service()
    storage_key = storage.save_bytes("books", extracted.extension, extracted.raw_bytes)

    safe_filename = Path(file.filename or "document").name[:255]
    derived_title = (title or Path(safe_filename).stem.replace("_", " ").replace("-", " ")).strip() or "Untitled Book"

    book = Book(
        user_id=current_user.id,
        title=derived_title[:300],
        author=author.strip()[:200] if author else None,
        original_filename=safe_filename,
        mime_type=extracted.mime_type,
        storage_key=storage_key,
        default_mode=default_mode,
        processing_status="completed",
    )
    db.add(book)
    db.flush()

    detected = detect_chapters(extracted.text, fallback_title=derived_title)
    for ch in detected:
        db.add(
            Chapter(
                book_id=book.id,
                chapter_number=ch.chapter_number,
                title=ch.title,
                extracted_text=ch.text,
                processing_status="completed",
            )
        )

    db.commit()
    db.refresh(book)
    return serialize_book(book, include_chapters=True)


@router.get("/{book_id}", response_model=BookOut)
def get_book(book: Book = Depends(get_owned_book)) -> BookOut:
    return serialize_book(book, include_chapters=True)


@router.delete("/{book_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_book(
    book: Book = Depends(get_owned_book),
    db: Session = Depends(get_db),
) -> None:
    storage = get_storage_service()
    storage.delete(book.storage_key)
    for ch in book.chapters:
        for af in ch.audio_files:
            if af.storage_key:
                storage.delete(af.storage_key)

    db.delete(book)
    db.commit()
