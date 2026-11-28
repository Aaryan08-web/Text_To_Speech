from datetime import datetime
from typing import Literal, Optional
from uuid import UUID
from pydantic import BaseModel, EmailStr, Field


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class RegisterRequest(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class UserOut(BaseModel):
    id: UUID
    name: str
    email: EmailStr
    avatar_url: Optional[str] = None
    email_verified: bool
    auth_provider: Literal["google", "email"] = "email"
    created_at: datetime

    model_config = {"from_attributes": True}


class UserPreferenceOut(BaseModel):
    preferred_voice: str
    narration_style: str
    playback_speed: float
    auto_advance_chapter: bool
    resume_last_position: bool

    model_config = {"from_attributes": True}


class UserPreferenceUpdate(BaseModel):
    preferred_voice: Optional[str] = None
    narration_style: Optional[str] = None
    playback_speed: Optional[float] = Field(default=None, ge=0.5, le=2.5)
    auto_advance_chapter: Optional[bool] = None
    resume_last_position: Optional[bool] = None
