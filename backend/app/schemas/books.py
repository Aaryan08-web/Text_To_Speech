from datetime import datetime
from typing import Literal, Optional
from uuid import UUID
from pydantic import BaseModel


class AudioFileOut(BaseModel):
    id: UUID
    chapter_id: UUID
    audio_mode: Literal["complete_audiobook", "ai_explanation"]
    voice_id: str
    emotion_style: str
    storage_key: Optional[str] = None
    audio_url: Optional[str] = None
    duration: Optional[float] = None
    processing_status: str
    provider_name: Optional[str] = None


class ChapterOut(BaseModel):
    id: UUID
    book_id: UUID
    chapter_number: int
    title: str
    extracted_text: str
    explanation_text: Optional[str] = None
    processing_status: str
    word_count: int
    audio_files: list[AudioFileOut] = []


class BookOut(BaseModel):
    id: UUID
    user_id: UUID
    title: str
    author: Optional[str] = None
    original_filename: str
    mime_type: str
    storage_key: str
    processing_status: str
    chapter_count: int
    default_mode: Literal["complete_audiobook", "ai_explanation"]
    created_at: datetime
    updated_at: datetime
    chapters: list[ChapterOut] = []


class LibraryOut(BaseModel):
    books: list[BookOut]
