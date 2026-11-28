import time
import urllib.parse
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.dependencies import get_current_user
from app.core.security import (
    create_session_token,
    generate_pkce_pair,
    generate_state_token,
    hash_password,
    verify_password,
)
from app.database.connection import get_db
from app.database.models import OAuthAccount, User, UserPreference
from app.schemas.auth import ForgotPasswordRequest, LoginRequest, RegisterRequest, UserOut
from app.services.google_auth import build_google_authorization_url, exchange_code_for_userinfo

router = APIRouter(prefix="/auth", tags=["Authentication"])

# In-memory PKCE state store: state -> (verifier, created_at_timestamp)
# Valid for 10 minutes (600 seconds)
_OAUTH_PKCE_STORE: dict[str, tuple[str, float]] = {}
_PKCE_TTL_SECONDS = 600.0


def _store_pkce(state: str, verifier: str) -> None:
    now = time.time()
    # Clean up stale entries older than TTL
    expired_keys = [k for k, (_, ts) in _OAUTH_PKCE_STORE.items() if now - ts > _PKCE_TTL_SECONDS]
    for k in expired_keys:
        _OAUTH_PKCE_STORE.pop(k, None)
    _OAUTH_PKCE_STORE[state] = (verifier, now)


def _consume_pkce(state: str) -> Optional[str]:
    now = time.time()
    entry = _OAUTH_PKCE_STORE.pop(state, None)
    if not entry:
        return None
    verifier, ts = entry
    if now - ts > _PKCE_TTL_SECONDS:
        return None
    return verifier


def _set_session_cookie(response: Response, user_id: str) -> None:
    settings = get_settings()
    token = create_session_token(user_id)
    response.set_cookie(
        key=settings.cookie_name,
        value=token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
        max_age=settings.access_token_expire_minutes * 60,
        path="/",
    )


def _to_user_out(user: User) -> UserOut:
    provider = "google" if user.oauth_accounts else "email"
    return UserOut(
        id=user.id,
        name=user.name,
        email=user.email,
        avatar_url=user.avatar_url,
        email_verified=user.email_verified,
        auth_provider=provider,
        created_at=user.created_at,
    )


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)) -> UserOut:
    return _to_user_out(current_user)


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(
    payload: RegisterRequest,
    response: Response,
    db: Session = Depends(get_db),
) -> UserOut:
    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        name=payload.name.strip(),
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        email_verified=False,
    )
    db.add(user)
    db.flush()

    prefs = UserPreference(user_id=user.id)
    db.add(prefs)
    db.commit()
    db.refresh(user)

    _set_session_cookie(response, str(user.id))
    return _to_user_out(user)


@router.post("/login", response_model=UserOut)
def login(
    payload: LoginRequest,
    response: Response,
    db: Session = Depends(get_db),
) -> UserOut:
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user or not user.password_hash or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    _set_session_cookie(response, str(user.id))
    return _to_user_out(user)


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest) -> dict[str, str]:
    # Always return generic message to avoid user enumeration
    return {
        "message": f"If an account exists for {payload.email}, password reset instructions will be sent."
    }


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(response: Response) -> None:
    settings = get_settings()
    response.delete_cookie(
        key=settings.cookie_name,
        path="/",
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
    )


@router.get("/google/login")
def google_login() -> RedirectResponse:
    state = generate_state_token()
    verifier, challenge = generate_pkce_pair()
    _store_pkce(state, verifier)
    url = build_google_authorization_url(state=state, code_challenge=challenge)
    return RedirectResponse(url=url)


@router.get("/google/callback")
async def google_callback(
    request: Request,
    code: Optional[str] = None,
    state: Optional[str] = None,
    error: Optional[str] = None,
    error_description: Optional[str] = None,
    db: Session = Depends(get_db),
) -> RedirectResponse:
    settings = get_settings()

    # Handle errors returned by Google authorization server
    if error or error_description:
        err_msg = error_description or error or "Google authorization was denied."
        return RedirectResponse(
            url=f"{settings.frontend_origin}/login?error={urllib.parse.quote(err_msg)}"
        )

    if not code or not state:
        return RedirectResponse(
            url=f"{settings.frontend_origin}/login?error=Missing+Google+authorization+code+or+state"
        )

    verifier = _consume_pkce(state)
    if not verifier:
        return RedirectResponse(
            url=f"{settings.frontend_origin}/login?error=Invalid+or+expired+OAuth+session.+Please+try+again."
        )

    try:
        userinfo = await exchange_code_for_userinfo(code=code, code_verifier=verifier)
    except HTTPException as exc:
        return RedirectResponse(
            url=f"{settings.frontend_origin}/login?error={urllib.parse.quote(str(exc.detail))}"
        )
    except Exception:
        return RedirectResponse(
            url=f"{settings.frontend_origin}/login?error=Failed+to+exchange+Google+authorization+code"
        )

    google_sub = str(userinfo.get("sub", ""))
    email = str(userinfo.get("email", "")).lower()
    if not google_sub or not email:
        return RedirectResponse(
            url=f"{settings.frontend_origin}/login?error=Incomplete+profile+returned+by+Google"
        )

    oauth_link = (
        db.query(OAuthAccount)
        .filter(
            OAuthAccount.provider == "google",
            OAuthAccount.provider_user_id == google_sub,
        )
        .first()
    )

    if oauth_link:
        user = oauth_link.user
        if not user.avatar_url and userinfo.get("picture"):
            user.avatar_url = userinfo.get("picture")
            db.commit()
    else:
        user = db.query(User).filter(User.email == email).first()
        if not user:
            user = User(
                name=userinfo.get("name") or email.split("@")[0],
                email=email,
                avatar_url=userinfo.get("picture"),
                email_verified=bool(userinfo.get("email_verified", True)),
            )
            db.add(user)
            db.flush()
            db.add(UserPreference(user_id=user.id))
        else:
            if not user.avatar_url and userinfo.get("picture"):
                user.avatar_url = userinfo.get("picture")
            user.email_verified = True

        db.add(
            OAuthAccount(
                user_id=user.id,
                provider="google",
                provider_user_id=google_sub,
            )
        )
        db.commit()
        db.refresh(user)

    redirect = RedirectResponse(url=f"{settings.frontend_origin}/app", status_code=status.HTTP_302_FOUND)
    _set_session_cookie(redirect, str(user.id))
    return redirect
