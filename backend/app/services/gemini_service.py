import asyncio
from google import genai
from google.genai import types
from fastapi import HTTPException, status

from app.core.config import get_settings

MAX_CHUNK_CHARS = 16000
MAX_RETRIES = 3

EXPLANATION_SYSTEM_INSTRUCTION = """You are an expert literary and technical educator creating Mode 2 AI Chapter Explanations for an audiobook platform.
Follow these strict rules:
1. Preserve the exact meaning and facts of the source chapter. Do not invent facts or external claims.
2. Explain complex, dense, or technical ideas in clear, accessible language suitable for listening.
3. Preserve important arguments, examples, and definitions.
4. Structure the output with clear headings and concise sections.
5. Distinguish clearly between what the author states and clarifying explanations.
6. Avoid unnecessary repetition or filler phrases."""


def _chunk_chapter_text(text: str, max_chars: int = MAX_CHUNK_CHARS) -> list[str]:
    if len(text) <= max_chars:
        return [text]

    paragraphs = text.split("\n\n")
    chunks: list[str] = []
    current: list[str] = []
    current_len = 0

    for para in paragraphs:
        if current and current_len + len(para) + 2 > max_chars:
            chunks.append("\n\n".join(current))
            current = [para]
            current_len = len(para)
        else:
            current.append(para)
            current_len += len(para) + 2

    if current:
        chunks.append("\n\n".join(current))
    return chunks


class GeminiService:
    def __init__(self) -> None:
        self.settings = get_settings()

    def _get_client(self) -> genai.Client:
        key = self.settings.gemini_api_key
        if not key or key in ("your_key_here", "your_api_key_here", "placeholder"):
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="GEMINI_API_KEY is not configured on the backend. Please set a valid key in backend/.env.",
            )
        return genai.Client(api_key=key)

    async def _generate_with_retry(self, prompt: str) -> str:
        client = self._get_client()
        delay = 1.5
        last_error: Exception | None = None

        for attempt in range(MAX_RETRIES):
            try:
                response = await asyncio.to_thread(
                    client.models.generate_content,
                    model=self.settings.gemini_model,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        system_instruction=EXPLANATION_SYSTEM_INSTRUCTION,
                    ),
                )
                text = (response.text or "").strip()
                if not text:
                    raise RuntimeError("Empty response returned by Gemini.")
                return text
            except Exception as exc:
                last_error = exc
                if attempt < MAX_RETRIES - 1:
                    await asyncio.sleep(delay)
                    delay *= 2

        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Gemini API request failed after retries: {last_error}",
        )

    async def generate_chapter_explanation(
        self,
        book_title: str,
        chapter_title: str,
        chapter_text: str,
    ) -> str:
        chunks = _chunk_chapter_text(chapter_text)
        if len(chunks) == 1:
            prompt = (
                f"Book: {book_title}\n"
                f"Chapter: {chapter_title}\n\n"
                f"Chapter text:\n{chunks[0]}\n\n"
                "Produce a thorough, well-structured explanation of this chapter."
            )
            return await self._generate_with_retry(prompt)

        # Long-chapter handling: explain chunk by chunk with rolling context, then unify
        partial_explanations: list[str] = []
        prior_context = ""
        for idx, chunk in enumerate(chunks, start=1):
            chunk_prompt = (
                f"Book: {book_title}\n"
                f"Chapter: {chapter_title} (Part {idx} of {len(chunks)})\n"
                f"{f'Context from previous part: {prior_context}' if prior_context else ''}\n\n"
                f"Source excerpt:\n{chunk}\n\n"
                "Explain this section clearly while preserving key concepts and details."
            )
            part_out = await self._generate_with_retry(chunk_prompt)
            partial_explanations.append(part_out)
            prior_context = part_out[:600]

        synthesis_prompt = (
            f"Book: {book_title}\n"
            f"Chapter: {chapter_title}\n\n"
            "Combine the following sequential section explanations into one cohesive, non-repetitive, "
            "structured chapter explanation suitable for audio narration:\n\n"
            + "\n\n---\n\n".join(partial_explanations)
        )
        return await self._generate_with_retry(synthesis_prompt)
