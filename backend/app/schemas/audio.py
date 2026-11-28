from datetime import datetime
from typing import Literal, Optional
from uuid import UUID
from pydantic import BaseModel, Field


class GenerateExplanationRequest(BaseModel):
    book_id: UUID


class GenerateNarrationRequest(BaseModel):
    chapter_id: UUID
    audio_mode: Literal["complete_audiobook", "ai_explanation"]
    voice_id: str
    emotion_style: str = "neutral"


class GenerateNarrationResponse(BaseModel):
    status: str
    message: str
    audio_url: Optional[str] = None
    duration: Optional[float] = None


class ListeningProgressUpdate(BaseModel):
    book_id: UUID
    chapter_id: UUID
    audio_mode: Literal["complete_audiobook", "ai_explanation"]
    current_position: int = Field(ge=0)
    completed: bool = False


class ListeningProgressOut(BaseModel):
    book_id: UUID
    chapter_id: UUID
    audio_mode: str
    current_position: int
    completed: bool
    updated_at: datetime

    model_config = {"from_attributes": True}
