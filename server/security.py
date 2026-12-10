"""Password hashing and JWT helpers."""
import os
import uuid
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt

JWT_ALGORITHM = "HS256"
JWT_EXPIRE_MINUTES = int(os.getenv("JWT_EXPIRE_MINUTES", "10080"))
ADMIN_JWT_EXPIRE_MINUTES = int(os.getenv("ADMIN_JWT_EXPIRE_MINUTES", "480"))  # admin sessions are shorter
JWT_SECRET = os.getenv("JWT_SECRET") or "dev-only-secret-change-me-please-0123456789"
if not os.getenv("JWT_SECRET"):
    print("WARNING: JWT_SECRET is not set; using an insecure development secret.")


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode("utf-8"), hashed.encode("utf-8"))
    except ValueError:
        return False


# Used to keep login timing similar when the e-mail address does not exist.
DUMMY_HASH = hash_password("wellnest-dummy-password")


def create_token(user_id: str, kind: str = "user") -> str:
    """kind is "user" or "admin". An admin token is not accepted by user endpoints and vice versa."""
    now = datetime.now(timezone.utc)
    minutes = ADMIN_JWT_EXPIRE_MINUTES if kind == "admin" else JWT_EXPIRE_MINUTES
    payload = {
        "sub": user_id,
        "typ": kind,
        "jti": uuid.uuid4().hex,
        "iat": now,
        "exp": now + timedelta(minutes=minutes),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def decode_token(token: str) -> dict:
    """Raises jwt.PyJWTError when the token is invalid or expired."""
    return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
