"""Helpers shared by main.py and the routers: authentication dependencies, validation and the audit log."""
import re
import time
from collections import defaultdict, deque
from datetime import datetime, timezone
from typing import Optional

import jwt
from bson import ObjectId
from bson.errors import InvalidId
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

import database as mongo
from security import decode_token

bearer = HTTPBearer(auto_error=False)
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def iso(value: datetime) -> str:
    return value.astimezone(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def public_user(user: dict) -> dict:
    return {
        "id": str(user["_id"]),
        "name": user["name"],
        "email": user["email"],
        "role": user.get("role", "user"),
        "createdAt": iso(user["createdAt"]),
    }


def unauthorized(detail: str = "Please log in to continue.") -> HTTPException:
    return HTTPException(status_code=401, detail=detail, headers={"WWW-Authenticate": "Bearer"})


def object_id(value: str) -> ObjectId:
    """Parses a MongoDB id from a URL; unknown or malformed ids are a 404."""
    try:
        return ObjectId(value)
    except (InvalidId, TypeError):
        raise HTTPException(status_code=404, detail="Not found.")


# ---------------------------------------------------------------- validation helpers
def normalize_name(value: str) -> str:
    value = " ".join(value.split())
    if len(value) < 2:
        raise ValueError("Name must contain at least 2 characters.")
    return value


def normalize_email(value: str) -> str:
    value = value.strip().lower()
    if not EMAIL_RE.match(value):
        raise ValueError("Enter a valid e-mail address.")
    return value


def validate_password(value: str) -> str:
    if len(value) < 8:
        raise ValueError("Password must be at least 8 characters.")
    if len(value.encode("utf-8")) > 72:
        raise ValueError("Password is too long (maximum 72 bytes).")
    return value


# ---------------------------------------------------------------- failed-login limiter
class FailureLimiter:
    """Blocks a key (IP + e-mail) after too many failed logins in a time window. Kept in memory."""

    def __init__(self, limit: int = 5, window: int = 900):
        self.limit = limit
        self.window = window
        self._failures: dict[str, deque] = defaultdict(deque)

    def _clean(self, key: str) -> deque:
        bucket = self._failures[key]
        now = time.time()
        while bucket and bucket[0] < now - self.window:
            bucket.popleft()
        return bucket

    def blocked(self, key: str) -> bool:
        return len(self._clean(key)) >= self.limit

    def fail(self, key: str) -> None:
        self._clean(key).append(time.time())

    def reset(self, key: str) -> None:
        self._failures.pop(key, None)


login_limiter = FailureLimiter()


def too_many_attempts() -> HTTPException:
    return HTTPException(status_code=429, detail="Too many failed attempts. Please wait 15 minutes and try again.")


# ---------------------------------------------------------------- authentication
def _load_account(credentials: Optional[HTTPAuthorizationCredentials], kind: str) -> dict:
    """Validates a bearer token of the given kind ("user" or "admin") and returns the account."""
    if credentials is None:
        raise unauthorized()
    try:
        payload = decode_token(credentials.credentials)
        user_id = ObjectId(payload["sub"])
        jti = payload["jti"]
    except (jwt.PyJWTError, InvalidId, KeyError):
        raise unauthorized("Your session has expired. Please log in again.")
    if payload.get("typ", "user") != kind:
        raise unauthorized("Please log in again." if kind == "user" else "Administrator login is required.")
    if mongo.revoked_tokens.find_one({"jti": jti}):
        raise unauthorized("You have been logged out. Please log in again.")
    user = mongo.users.find_one({"_id": user_id})
    if user is None:
        raise unauthorized("Account not found. Please log in again.")
    if user.get("disabled"):
        raise unauthorized("This account has been suspended.")
    valid_after = user.get("tokensValidAfter")
    if valid_after is not None and int(payload.get("iat", 0)) < int(valid_after.timestamp()):
        raise unauthorized("Your session was ended by an administrator. Please log in again.")
    user["_token"] = payload
    return user


def get_current_user(credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer)) -> dict:
    user = _load_account(credentials, "user")
    if user.get("role") == "admin":
        raise unauthorized("Administrator accounts sign in on the admin page.")
    return user


def require_admin(credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer)) -> dict:
    user = _load_account(credentials, "admin")
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Administrator access is required.")
    return user


# ---------------------------------------------------------------- audit log + settings
def audit(admin: Optional[dict], action: str, target: str = "", details: str = "") -> None:
    """Records an administrator action. Never raises: logging must not break the action itself."""
    try:
        mongo.audit_logs.insert_one({
            "at": datetime.now(timezone.utc),
            "adminId": str(admin["_id"]) if admin else "",
            "admin": admin["email"] if admin else "",
            "action": action,
            "target": target[:200],
            "details": details[:300],
        })
    except Exception:  # noqa: BLE001
        pass


def registration_open() -> bool:
    doc = mongo.settings.find_one({"_id": "site"})
    return bool(doc.get("registrationOpen", True)) if doc else True
