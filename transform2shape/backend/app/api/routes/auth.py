import hashlib
import hmac
import re
import secrets
import uuid
from fastapi import APIRouter, Depends, Header, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.errors import ValidationError
from app.db.database import get_db
from app.db.models import User, UserSession

router = APIRouter(tags=["auth"])

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=3, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=255)
    password: str = Field(..., min_length=1, max_length=128)


class UserPublic(BaseModel):
    id: str
    name: str
    email: str


class AuthResponse(BaseModel):
    user: UserPublic
    token: str


def _hash_password(password: str, salt: str | None = None) -> str:
    salt_hex = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt_hex.encode("utf-8"),
        100_000,
    ).hex()
    return f"{salt_hex}${digest}"


def _verify_password(password: str, stored_hash: str) -> bool:
    if "$" not in stored_hash:
        return False
    salt_hex, _ = stored_hash.split("$", 1)
    expected = _hash_password(password, salt=salt_hex)
    return hmac.compare_digest(expected, stored_hash)


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def _extract_token(authorization: str | None, query_token: str | None) -> str | None:
    if authorization:
        scheme, _, value = authorization.partition(" ")
        if scheme.lower() == "bearer" and value.strip():
            return value.strip()
    if query_token and query_token.strip():
        return query_token.strip()
    return None


def _create_session(db: Session, user: User) -> str:
    raw_token = secrets.token_urlsafe(32)
    session = UserSession(
        token_hash=_hash_token(raw_token),
        user_id=user.id,
    )
    db.add(session)
    db.commit()
    return raw_token


def get_optional_current_user(
    authorization: str | None = Header(default=None),
    token: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> User | None:
    raw_token = _extract_token(authorization, token)
    if not raw_token:
        return None
    session = (
        db.query(UserSession)
        .filter(UserSession.token_hash == _hash_token(raw_token))
        .first()
    )
    if not session or not session.user:
        raise HTTPException(status_code=401, detail="Invalid or expired session.")
    return session.user


def get_current_user(user: User | None = Depends(get_optional_current_user)) -> User:
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required.")
    return user


@router.post("/api/auth/register", response_model=AuthResponse)
def register_user(payload: RegisterRequest, db: Session = Depends(get_db)):
    clean_email = payload.email.strip().lower()
    if not EMAIL_REGEX.match(clean_email):
        raise ValidationError("Please enter a valid email address.")

    existing = db.query(User).filter(User.email == clean_email).first()
    if existing:
        raise ValidationError("An account with this email already exists. Please sign in.")

    user = User(
        id=uuid.uuid4().hex,
        name=payload.name.strip(),
        email=clean_email,
        password_hash=_hash_password(payload.password),
    )
    db.add(user)
    db.commit()

    token = _create_session(db, user)
    return AuthResponse(
        user=UserPublic(id=user.id, name=user.name, email=user.email),
        token=token,
    )


@router.post("/api/auth/login", response_model=AuthResponse)
def login_user(payload: LoginRequest, db: Session = Depends(get_db)):
    clean_email = payload.email.strip().lower()
    if not EMAIL_REGEX.match(clean_email):
        raise ValidationError("Please enter a valid email address.")

    user = db.query(User).filter(User.email == clean_email).first()
    if not user or not _verify_password(payload.password, user.password_hash):
        raise ValidationError("Invalid email or password.")

    token = _create_session(db, user)
    return AuthResponse(
        user=UserPublic(id=user.id, name=user.name, email=user.email),
        token=token,
    )


@router.get("/api/auth/me", response_model=UserPublic)
def get_me(current_user: User = Depends(get_current_user)):
    return UserPublic(
        id=current_user.id,
        name=current_user.name,
        email=current_user.email,
    )


@router.post("/api/auth/logout")
def logout_user(
    authorization: str | None = Header(default=None),
    token: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    raw_token = _extract_token(authorization, token)
    if raw_token:
        db.query(UserSession).filter(
            UserSession.token_hash == _hash_token(raw_token)
        ).delete()
        db.commit()
    return {"logged_out": True}
