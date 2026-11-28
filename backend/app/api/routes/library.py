from typing import Optional
from fastapi import APIRouter, Depends
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.api.routes.books import serialize_book
from app.core.dependencies import get_current_user
from app.database.connection import get_db
from app.database.models import Book, User
from app.schemas.books import LibraryOut

router = APIRouter(prefix="/library", tags=["Library"])


@router.get("", response_model=LibraryOut)
def list_library(
    q: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LibraryOut:
    query = db.query(Book).filter(Book.user_id == current_user.id)
    if q and q.strip():
        term = f"%{q.strip()}%"
        query = query.filter(or_(Book.title.ilike(term), Book.author.ilike(term)))

    books = query.order_by(Book.updated_at.desc()).all()
    return LibraryOut(books=[serialize_book(book, include_chapters=False) for book in books])
