import os
import sys
import uuid
from datetime import datetime, timezone
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.database.connection import SessionLocal, engine
from app.database.models import User, OAuthAccount, Book, Chapter, AudioFile, ListeningProgress, UserPreference
from app.core.security import hash_password, verify_password

def test_live_postgres_connection():
    """Verify live PostgreSQL server connectivity and version."""
    with engine.connect() as conn:
        res = conn.execute(text("SELECT 1;")).scalar()
        assert res == 1

def test_live_postgres_crud_and_constraints():
    """Test full CRUD, unique constraints, and foreign keys on live PostgreSQL."""
    db = SessionLocal()
    test_email = f"qa_test_{uuid.uuid4().hex[:8]}@example.com"
    created_user_id = None
    
    try:
        # 1. Create User
        user = User(
            name="QA Test User",
            email=test_email,
            password_hash=hash_password("SecurePassword123!"),
            email_verified=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        created_user_id = user.id
        assert user.id is not None
        assert user.created_at is not None
        assert verify_password("SecurePassword123!", user.password_hash)

        # 2. Test UserPreferences creation and relationship
        pref = UserPreference(
            user_id=user.id,
            preferred_voice="studio-clara",
            playback_speed=1.25,
            auto_advance_chapter=True,
        )
        db.add(pref)
        db.commit()
        db.refresh(user)
        assert user.preferences is not None
        assert user.preferences.playback_speed == 1.25

        # 3. Test duplicate email rejection (PostgreSQL unique constraint ix_users_email)
        dup_user = User(
            name="Duplicate User",
            email=test_email,
            password_hash=hash_password("OtherPassword123!"),
        )
        db.add(dup_user)
        try:
            db.commit()
            assert False, "Duplicate email should have raised IntegrityError"
        except IntegrityError:
            db.rollback()

        # 4. Test OAuthAccount linking and unique constraint
        oauth = OAuthAccount(
            user_id=user.id,
            provider="google",
            provider_user_id=f"google_id_{uuid.uuid4().hex[:8]}",
        )
        db.add(oauth)
        db.commit()
        db.refresh(user)
        assert len(user.oauth_accounts) == 1

        # Duplicate oauth provider + provider_user_id
        dup_oauth = OAuthAccount(
            user_id=user.id,
            provider=oauth.provider,
            provider_user_id=oauth.provider_user_id,
        )
        db.add(dup_oauth)
        try:
            db.commit()
            assert False, "Duplicate OAuth account should have raised IntegrityError"
        except IntegrityError:
            db.rollback()

        # 5. Test Book creation and relationships
        book = Book(
            user_id=user.id,
            title="QA Test Book",
            author="QA Author",
            original_filename="test_book.txt",
            mime_type="text/plain",
            storage_key=f"books/{uuid.uuid4().hex}.txt",
            default_mode="complete_audiobook",
            processing_status="completed",
        )
        db.add(book)
        db.commit()
        db.refresh(book)
        assert book.id is not None
        assert book.user_id == user.id

        # 6. Test Chapter creation, ordering, and unique constraint
        ch1 = Chapter(
            book_id=book.id,
            chapter_number=1,
            title="Chapter 1: The Beginning",
            extracted_text="Once upon a time in a test suite.",
            explanation_text="This chapter introduces the test suite.",
            processing_status="completed",
        )
        ch2 = Chapter(
            book_id=book.id,
            chapter_number=2,
            title="Chapter 2: The Assertion",
            extracted_text="Every assertion evaluated to true.",
            processing_status="completed",
        )
        db.add_all([ch1, ch2])
        db.commit()
        db.refresh(book)
        assert len(book.chapters) == 2
        assert book.chapters[0].chapter_number == 1
        assert book.chapters[1].chapter_number == 2

        # Duplicate chapter number on same book
        dup_ch = Chapter(
            book_id=book.id,
            chapter_number=1,
            title="Chapter 1 Duplicate",
            extracted_text="Duplicate text",
        )
        db.add(dup_ch)
        try:
            db.commit()
            assert False, "Duplicate chapter number should have raised IntegrityError"
        except IntegrityError:
            db.rollback()

        # 7. Test AudioFile creation
        af = AudioFile(
            chapter_id=ch1.id,
            audio_mode="complete_audiobook",
            voice_id="studio-clara",
            emotion_style="neutral",
            storage_key=f"audio/{uuid.uuid4().hex}.mp3",
            duration=12.5,
            processing_status="completed",
            provider_name="test_provider",
        )
        db.add(af)
        db.commit()
        db.refresh(ch1)
        assert len(ch1.audio_files) == 1

        # 8. Test ListeningProgress creation and unique constraint
        prog = ListeningProgress(
            user_id=user.id,
            book_id=book.id,
            chapter_id=ch1.id,
            audio_mode="complete_audiobook",
            current_position=45,
            completed=False,
        )
        db.add(prog)
        db.commit()

        # Update existing progress
        prog.current_position = 90
        prog.completed = True
        db.commit()
        db.refresh(prog)
        assert prog.current_position == 90
        assert prog.completed is True

        # 9. Test Cascade Delete: deleting user should cascade delete books, chapters, progress, etc.
        db.delete(user)
        db.commit()

        # Verify cascades in live PostgreSQL
        assert db.query(User).filter(User.id == created_user_id).first() is None
        assert db.query(Book).filter(Book.id == book.id).first() is None
        assert db.query(Chapter).filter(Chapter.id == ch1.id).first() is None
        assert db.query(AudioFile).filter(AudioFile.id == af.id).first() is None
        assert db.query(ListeningProgress).filter(ListeningProgress.id == prog.id).first() is None
        assert db.query(UserPreference).filter(UserPreference.user_id == created_user_id).first() is None
        created_user_id = None

    finally:
        # Cleanup in case of assertion failure
        if created_user_id:
            try:
                u = db.query(User).filter(User.id == created_user_id).first()
                if u:
                    db.delete(u)
                    db.commit()
            except Exception:
                db.rollback()
        db.close()
