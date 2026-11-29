import os
import sys
import uuid
from datetime import datetime, timezone
from unittest.mock import patch
from fastapi import HTTPException
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Ensure backend directory is in path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.main import app
from app.core.config import get_settings
from app.core.security import hash_password, verify_password, create_session_token, decode_session_token
from app.database.connection import Base, get_db
from app.database.models import User, OAuthAccount, Book, Chapter, AudioFile, ListeningProgress, UserPreference
from app.api.routes import auth

client = TestClient(app)
settings = get_settings()

def test_app_imports_and_health():
    """Verify application imports and health check endpoint."""
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert "tts_configured" in data
    assert "gemini_configured" in data

def test_security_hash_and_verify():
    """Verify password hashing with bcrypt and verification."""
    password = "SuperSecretPassword123!"
    hashed = hash_password(password)
    assert hashed != password
    assert verify_password(password, hashed) is True
    assert verify_password("WrongPassword", hashed) is False

def test_session_token_lifecycle():
    """Verify session token creation and decoding."""
    test_user_id = str(uuid.uuid4())
    token = create_session_token(test_user_id)
    assert isinstance(token, str)
    decoded = decode_session_token(token)
    assert decoded == test_user_id

def test_pkce_generation():
    """Verify PKCE verifier and challenge generation."""
    verifier, challenge = auth.generate_pkce_pair()
    assert len(verifier) >= 43
    assert len(challenge) >= 43
    assert verifier != challenge

def test_oauth_state_and_pkce_ttl():
    """Verify OAuth state storage, retrieval, and consumption."""
    state = auth.generate_state_token()
    verifier, challenge = auth.generate_pkce_pair()
    auth._store_pkce(state, verifier)
    
    # First consume succeeds
    consumed = auth._consume_pkce(state)
    assert consumed == verifier
    
    # Second consume fails (single-use / replay protection)
    consumed_again = auth._consume_pkce(state)
    assert consumed_again is None

def test_google_login_redirect_url():
    """Verify Google OAuth authorization URL generation."""
    response = client.get("/api/v1/auth/google/login", follow_redirects=False)
    assert response.status_code == 307
    location = response.headers.get("location")
    assert location is not None
    assert "accounts.google.com" in location
    assert "response_type=code" in location
    assert "code_challenge=" in location
    assert "code_challenge_method=S256" in location
    assert "state=" in location

def test_google_callback_missing_params():
    """Verify Google callback gracefully handles missing parameters."""
    response = client.get("/api/v1/auth/google/callback", follow_redirects=False)
    assert response.status_code == 307
    location = response.headers.get("location")
    assert "/login?error=" in location

def test_google_callback_user_denied():
    """Verify Google callback handles user denial / access_denied error."""
    response = client.get(
        "/api/v1/auth/google/callback?error=access_denied&error_description=User+denied+access",
        follow_redirects=False
    )
    assert response.status_code == 307
    location = response.headers.get("location")
    assert "/login?error=" in location

def test_google_callback_invalid_state():
    """Verify Google callback rejects forged/expired state."""
    response = client.get(
        "/api/v1/auth/google/callback?code=fake_code&state=nonexistent_state",
        follow_redirects=False
    )
    assert response.status_code == 307
    location = response.headers.get("location")
    assert "/login?error=" in location
    assert "Invalid+or+expired" in location

def test_unauthenticated_protected_route():
    """Verify protected routes reject unauthenticated requests."""
    response = client.get("/api/v1/auth/me")
    assert response.status_code == 401
    assert "Authentication required" in response.json()["detail"]

    response = client.get("/api/v1/library")
    assert response.status_code == 401

def test_google_oauth_missing_config():
    """Verify that unconfigured Google OAuth credentials raise 503 with a clear explanation."""
    from app.services.google_auth import build_google_authorization_url
    with patch("app.services.google_auth.get_settings") as mock_settings:
        mock_settings.return_value.google_client_id = ""
        mock_settings.return_value.google_client_secret = ""
        try:
            build_google_authorization_url("state123", "challenge123")
            assert False, "Expected HTTPException"
        except HTTPException as exc:
            assert exc.status_code == 503
            assert "Google OAuth is not configured on the backend" in exc.detail

