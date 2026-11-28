import os
import sys
import uuid
import io
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.main import app
from app.core.config import get_settings
from app.database.connection import SessionLocal
from app.database.models import User, Book, Chapter

client = TestClient(app)
settings = get_settings()

def test_live_full_api_user_journey():
    """Complete user journey against LIVE PostgreSQL."""
    # Ensure real PostgreSQL dependency is used (clear any leftover overrides)
    app.dependency_overrides.clear()
    db = SessionLocal()
    unique_suffix = uuid.uuid4().hex[:8]
    email_a = f"alice_{unique_suffix}@example.com"
    email_b = f"bob_{unique_suffix}@example.com"
    user_a_id = None
    user_b_id = None

    try:
        # 1. Register User A
        reg_resp = client.post("/api/v1/auth/register", json={
            "name": "Alice QA",
            "email": email_a,
            "password": "PasswordAlice123!"
        })
        assert reg_resp.status_code == 201, reg_resp.text
        user_a_data = reg_resp.json()
        user_a_id = user_a_data["id"]
        cookie_a = reg_resp.cookies.get(settings.cookie_name)
        assert cookie_a is not None

        # Confirm User A in live PostgreSQL
        db_user_a = db.query(User).filter(User.email == email_a).first()
        assert db_user_a is not None
        assert db_user_a.name == "Alice QA"

        # 2. Get /me for User A
        me_resp = client.get("/api/v1/auth/me", cookies={settings.cookie_name: cookie_a})
        assert me_resp.status_code == 200
        assert me_resp.json()["email"] == email_a

        # 3. Update User A preferences
        pref_resp = client.put("/api/v1/users/preferences", json={
            "preferred_voice": "studio-marcus",
            "playback_speed": 1.5,
            "auto_advance_chapter": False
        }, cookies={settings.cookie_name: cookie_a})
        assert pref_resp.status_code == 200
        assert pref_resp.json()["playback_speed"] == 1.5

        # 4. Upload a book (TXT format with chapters) for User A
        book_content = (
            "Chapter 1: The Awakening\n\n"
            "The dawn was breaking across the quiet mountains.\n\n"
            "Chapter 2: The Journey\n\n"
            "They set forth along the winding river path.\n"
        ).encode("utf-8")

        upload_resp = client.post(
            "/api/v1/books/upload",
            files={"file": ("awakening.txt", io.BytesIO(book_content), "text/plain")},
            data={"title": "The Awakening", "author": "Alice QA", "default_mode": "complete_audiobook"},
            cookies={settings.cookie_name: cookie_a}
        )
        assert upload_resp.status_code == 201, upload_resp.text
        book_data = upload_resp.json()
        book_id = book_data["id"]
        assert book_data["title"] == "The Awakening"
        assert book_data["chapter_count"] == 2
        assert len(book_data["chapters"]) == 2
        assert book_data["chapters"][0]["title"] == "Chapter 1: The Awakening"
        assert book_data["chapters"][1]["title"] == "Chapter 2: The Journey"

        # Confirm Book & Chapters saved in live PostgreSQL
        db_book = db.query(Book).filter(Book.id == uuid.UUID(book_id)).first()
        assert db_book is not None
        assert len(db_book.chapters) == 2

        # 5. List Library for User A
        lib_resp = client.get("/api/v1/library", cookies={settings.cookie_name: cookie_a})
        assert lib_resp.status_code == 200
        lib_books = lib_resp.json()["books"]
        assert any(b["id"] == book_id for b in lib_books)

        # 6. Save listening progress for User A
        ch1_id = book_data["chapters"][0]["id"]
        prog_resp = client.put("/api/v1/audio/progress", json={
            "book_id": book_id,
            "chapter_id": ch1_id,
            "audio_mode": "complete_audiobook",
            "current_position": 120,
            "completed": True
        }, cookies={settings.cookie_name: cookie_a})
        assert prog_resp.status_code == 200
        assert prog_resp.json()["current_position"] == 120
        assert prog_resp.json()["completed"] is True

        # 7. Register User B
        reg_b_resp = client.post("/api/v1/auth/register", json={
            "name": "Bob QA",
            "email": email_b,
            "password": "PasswordBob123!"
        })
        assert reg_b_resp.status_code == 201
        user_b_data = reg_b_resp.json()
        user_b_id = user_b_data["id"]
        cookie_b = reg_b_resp.cookies.get(settings.cookie_name)

        # 8. User B Library should be EMPTY (Data Isolation / IDOR Protection)
        lib_b_resp = client.get("/api/v1/library", cookies={settings.cookie_name: cookie_b})
        assert lib_b_resp.status_code == 200
        assert len(lib_b_resp.json()["books"]) == 0

        # 9. User B attempts to access User A's book -> 404 Not Found
        idor_resp = client.get(f"/api/v1/books/{book_id}", cookies={settings.cookie_name: cookie_b})
        assert idor_resp.status_code == 404
        assert "Book not found" in idor_resp.json()["detail"]

        # 10. User B attempts to save progress on User A's book -> 404 Not Found
        idor_prog = client.put("/api/v1/audio/progress", json={
            "book_id": book_id,
            "chapter_id": ch1_id,
            "audio_mode": "complete_audiobook",
            "current_position": 50,
            "completed": False
        }, cookies={settings.cookie_name: cookie_b})
        assert idor_prog.status_code == 404

        # 11. User A logout
        logout_resp = client.post("/api/v1/auth/logout", cookies={settings.cookie_name: cookie_a})
        assert logout_resp.status_code == 204

    finally:
        # Clean up test users and their books via cascade delete in PostgreSQL
        for uid in [user_a_id, user_b_id]:
            if uid:
                try:
                    u = db.query(User).filter(User.id == uuid.UUID(uid)).first()
                    if u:
                        db.delete(u)
                        db.commit()
                except Exception:
                    db.rollback()
        db.close()
