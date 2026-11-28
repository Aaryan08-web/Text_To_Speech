import abc
from dataclasses import dataclass
from typing import Literal, Optional

from app.core.config import get_settings

NarrationStyle = Literal[
    "neutral",
    "emotional",
    "intense",
    "sarcastic",
    "professional",
    "dramatic",
]


@dataclass
class TTSGenerationRequest:
    text: str
    voice_id: str
    language: str = "en"
    narration_style: NarrationStyle = "neutral"


@dataclass
class TTSGenerationResult:
    status: Literal["completed", "pending", "not_configured", "failed"]
    provider_name: str
    message: str
    audio_bytes: Optional[bytes] = None
    duration_seconds: Optional[float] = None
    content_type: str = "audio/mpeg"


class TTSProvider(abc.ABC):
    provider_name: str = "base"
    supported_styles: set[str] = {"neutral"}

    def map_style(self, requested_style: str) -> str:
        return requested_style if requested_style in self.supported_styles else "neutral"

    @abc.abstractmethod
    async def synthesize(self, request: TTSGenerationRequest) -> TTSGenerationResult:
        """Synthesize speech audio from input text."""


class UnconfiguredTTSProvider(TTSProvider):
    provider_name = "unconfigured"
    supported_styles = {"neutral", "professional"}

    async def synthesize(self, request: TTSGenerationRequest) -> TTSGenerationResult:
        return TTSGenerationResult(
            status="not_configured",
            provider_name=self.provider_name,
            message=(
                "No TTS provider is configured yet. Audio generation is queued as pending "
                "until a TTS backend provider is enabled."
            ),
            audio_bytes=None,
            duration_seconds=None,
        )


def get_tts_service() -> TTSProvider:
    settings = get_settings()
    if settings.tts_provider == "unconfigured" or not settings.tts_provider:
        return UnconfiguredTTSProvider()
    return UnconfiguredTTSProvider()
