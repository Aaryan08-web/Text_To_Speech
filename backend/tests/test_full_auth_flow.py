import os
import sys
import uuid
from unittest.mock import AsyncMock, patch
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.main import app
from app.core.config import get_settings
from app.core.security import create_session_token
from app.database.connection import Base, get_db
from app.database.models import User, OAuthAccount, Book, Chapter, AudioFile, ListeningProgress, UserPreference
from app.api.routes import auth

# Isolated test in-memory database
test_engine = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

client = TestClient(app)
settings = get_settings()

def setup_module():
    Base.metadata.create_all(bind=test_engine)

def teardown_module():
    Base.metadata.drop_all(bind=test_engine)
    app.dependency_overrides.clear()

def test_full_email_registration_and_login():
    """Test complete email/password registration, login, me, and duplicate handling."""
    # 1. Register new user
    reg_payload = {
        "name": "Jane Austen",
        "email": "jane@example.com",
        "password": "ValidPassword123!"
    }
    resp = client.post("/api/v1/auth/register", json=reg_payload)
    assert resp.status_code == 201, resp.text
    user_data = resp.json()
    assert user_data["name"] == "Jane Austen"
    assert user_data["email"] == "jane@example.com"
    assert "password_hash" not in user_data
    assert "password" not in user_data
    
    # Check session cookie was set
    cookie = resp.cookies.get(settings.cookie_name)
    assert cookie is not None

    # 2. Duplicate registration attempt should return 409 Conflict
    dup_resp = client.post("/api/v1/auth/register", json=reg_payload)
    assert dup_resp.status_code == 409
    assert "already exists" in dup_resp.json()["detail"]

    # 3. Retrieve current user with session cookie
    me_resp = client.get("/api/v1/auth/me", cookies={settings.cookie_name: cookie})
    assert me_resp.status_code == 200
    assert me_resp.json()["email"] == "jane@example.com"

    # 4. Invalid login attempt
    bad_login = client.post("/api/v1/auth/login", json={
        "email": "jane@example.com",
        "password": "WrongPassword123!"
    })
    assert bad_login.status_code == 401
    assert "Invalid email or password" in bad_login.json()["detail"]

    # 5. Valid login attempt
    login_resp = client.post("/api/v1/auth/login", json={
        "email": "jane@example.com",
        "password": "ValidPassword123!"
    })
    assert login_resp.status_code == 200
    new_cookie = login_resp.cookies.get(settings.cookie_name)
    assert new_cookie is not None

    # 6. Logout should clear session cookie
    logout_resp = client.post("/api/v1/auth/logout", cookies={settings.cookie_name: new_cookie})
    assert logout_resp.status_code == 204
    # Ensure delete cookie header was set
    assert any("cadence_session=;" in h or 'cadence_session=""' in h for h in logout_resp.headers.get_list("set-cookie"))

def test_bearer_token_authorization():
    """Verify that Authorization: Bearer token works identically to cookie."""
    db = TestingSessionLocal()
    user = db.query(User).filter(User.email == "jane@example.com").first()
    token = create_session_token(str(user.id))
    db.close()

    resp = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 200
    assert resp.json()["email"] == "jane@example.com"

def test_google_oauth_callback_flow_and_linking():
    """Test Google OAuth code exchange, user creation, repeated login, and account linking."""
    # Step 1: Initiate OAuth and obtain state + verifier
    state = auth.generate_state_token()
    verifier, challenge = auth.generate_pkce_pair()
    auth._store_pkce(state, verifier)

    fake_google_profile = {
        "sub": "google-user-id-99999",
        "email": "google.user@gmail.com",
        "name": "Google User",
        "picture": "https://lh3.googleusercontent.com/photo.jpg",
        "email_verified": True,
    }

    # Step 2: Callback with valid code and state (mocking Google token/userinfo exchange)
    with patch("app.api.routes.auth.exchange_code_for_userinfo", new_callable=AsyncMock) as mock_exchange:
        mock_exchange.return_value = fake_google_profile
        
        callback_resp = client.get(
            f"/api/v1/auth/google/callback?code=valid_google_code&state={state}",
            follow_redirects=False
        )
        assert callback_resp.status_code == 302
        assert "/app" in callback_resp.headers.get("location")
        session_cookie = callback_resp.cookies.get(settings.cookie_name)
        assert session_cookie is not None

    # Verify user and oauth record exist in database
    db = TestingSessionLocal()
    user = db.query(User).filter(User.email == "google.user@gmail.com").first()
    assert user is not None
    assert user.name == "Google User"
    assert user.avatar_url == "https://lh3.googleusercontent.com/photo.jpg"
    
    oauth_acc = db.query(OAuthAccount).filter(OAuthAccount.user_id == user.id).first()
    assert oauth_acc is not None
    assert oauth_acc.provider == "google"
    assert oauth_acc.provider_user_id == "google-user-id-99999"
    db.close()

    # Step 3: Repeated login with the same Google account should NOT create a duplicate user
    state2 = auth.generate_state_token()
    verifier2, _ = auth.generate_pkce_pair()
    auth._store_pkce(state2, verifier2)

    with patch("app.api.routes.auth.exchange_code_for_userinfo", new_callable=AsyncMock) as mock_exchange:
        mock_exchange.return_value = fake_google_profile
        callback_resp2 = client.get(
            f"/api/v1/auth/google/callback?code=another_code&state={state2}",
            follow_redirects=False
        )
        assert callback_resp2.status_code == 302
    
    db = TestingSessionLocal()
    users_count = db.query(User).filter(User.email == "google.user@gmail.com").count()
    assert users_count == 1
    oauth_count = db.query(OAuthAccount).filter(OAuthAccount.provider_user_id == "google-user-id-99999").count()
    assert oauth_count == 1
    db.close()

def test_user_data_isolation():
    """Verify that User B cannot access User A's data (IDOR protection)."""
    db = TestingSessionLocal()
    user_a = db.query(User).filter(User.email == "jane@example.com").first()
    user_b = db.query(User).filter(User.email == "google.user@gmail.com").first()
    user_a_id = str(user_a.id)
    user_b_id = str(user_b.id)

    # User A creates a book
    book_a = Book(
        id=uuid.uuid4(),
        user_id=user_a.id,
        title="Pride and Prejudice",
        author="Jane Austen",
        original_filename="pride.pdf",
        mime_type="application/pdf",
        storage_key="books/pride_123.pdf",
        default_mode="complete_audiobook",
        processing_status="completed"
    )
    db.add(book_a)
    db.commit()
    book_id = str(book_a.id)
    db.close()

    # User A accesses their book -> 200 OK
    token_a = create_session_token(user_a_id)
    resp_a = client.get(f"/api/v1/books/{book_id}", cookies={settings.cookie_name: token_a})
    assert resp_a.status_code == 200
    assert resp_a.json()["title"] == "Pride and Prejudice"

    # User B attempts to access User A's book -> 404 Not Found (ownership enforced!)
    token_b = create_session_token(user_b_id)
    resp_b = client.get(f"/api/v1/books/{book_id}", cookies={settings.cookie_name: token_b})
    assert resp_b.status_code == 404
    assert "Book not found" in resp_b.json()["detail"]
