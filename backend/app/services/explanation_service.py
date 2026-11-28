from sqlalchemy.orm import Session

from app.database.models import Book, Chapter
from app.services.gemini_service import GeminiService


class ExplanationService:
    def __init__(self, gemini_service: GeminiService | None = None) -> None:
        self.gemini = gemini_service or GeminiService()

    async def explain_chapter(self, db: Session, book: Book, chapter: Chapter) -> Chapter:
        chapter.processing_status = "processing"
        db.commit()

        try:
            explanation = await self.gemini.generate_chapter_explanation(
                book_title=book.title,
                chapter_title=chapter.title,
                chapter_text=chapter.extracted_text,
            )
            chapter.explanation_text = explanation
            chapter.processing_status = "completed"
            db.commit()
            db.refresh(chapter)
            return chapter
        except Exception:
            chapter.processing_status = "failed"
            db.commit()
            raise
