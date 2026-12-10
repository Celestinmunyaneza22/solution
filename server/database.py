"""MongoDB connection and collection helpers for Wellnest."""
import logging
import os

from pymongo import ASCENDING, DESCENDING, MongoClient
from pymongo.errors import PyMongoError

from security import hash_password, verify_password

logger = logging.getLogger("wellnest.db")

MONGODB_URI = os.getenv("MONGODB_URI", "mongodb://127.0.0.1:27017")
MONGODB_DB = os.getenv("MONGODB_DB", "wellnest")

# The client connects lazily, so the API can start even if MongoDB is still starting.
client = MongoClient(MONGODB_URI, tz_aware=True, serverSelectionTimeoutMS=3000)
db = client[MONGODB_DB]

users = db["users"]
assessments = db["assessments"]
revoked_tokens = db["revoked_tokens"]
posts = db["posts"]
visits = db["visits"]
media = db["media"]
audit_logs = db["audit_logs"]
settings = db["settings"]

_indexes_ready = False
_admin_ready = False


def ensure_indexes() -> bool:
    """Create indexes once. Returns False when MongoDB cannot be reached."""
    global _indexes_ready
    if _indexes_ready:
        return True
    try:
        users.create_index([("email", ASCENDING)], unique=True)
        assessments.create_index([("userId", ASCENDING), ("date", DESCENDING)])
        revoked_tokens.create_index([("jti", ASCENDING)], unique=True)
        # Revoked tokens are removed automatically once they would have expired anyway.
        revoked_tokens.create_index([("expiresAt", ASCENDING)], expireAfterSeconds=0)
        posts.create_index([("published", ASCENDING), ("createdAt", DESCENDING)])
        visits.create_index([("createdAt", DESCENDING)])
        visits.create_index([("visitorId", ASCENDING)])
        audit_logs.create_index([("at", DESCENDING)])
        _indexes_ready = True
        return True
    except PyMongoError as exc:
        logger.warning("MongoDB is not reachable yet: %s", exc)
        return False


def ping() -> bool:
    try:
        client.admin.command("ping")
        return True
    except PyMongoError:
        return False


def ensure_admin() -> None:
    """Create or update the administrator account from ADMIN_EMAIL / ADMIN_PASSWORD (once per run)."""
    global _admin_ready
    if _admin_ready:
        return
    email = os.getenv("ADMIN_EMAIL", "").strip().lower()
    password = os.getenv("ADMIN_PASSWORD", "")
    if not email or not password:
        logger.warning("ADMIN_EMAIL / ADMIN_PASSWORD are not set: the admin panel is disabled.")
        _admin_ready = True
        return
    if len(password) < 8 or len(password.encode("utf-8")) > 72:
        logger.warning("ADMIN_PASSWORD must be 8 to 72 characters long: the admin account was not created.")
        _admin_ready = True
        return
    try:
        from datetime import datetime, timezone

        user = users.find_one({"email": email})
        if user is None:
            users.insert_one({
                "name": os.getenv("ADMIN_NAME", "Administrator").strip() or "Administrator",
                "email": email,
                "passwordHash": hash_password(password),
                "role": "admin",
                "createdAt": datetime.now(timezone.utc),
            })
            print(f"Admin account created: {email}")
        else:
            changes = {}
            if user.get("role") != "admin":
                changes["role"] = "admin"
            if user.get("disabled"):
                changes["disabled"] = False
            if not verify_password(password, user["passwordHash"]):
                changes["passwordHash"] = hash_password(password)
            if changes:
                users.update_one({"_id": user["_id"]}, {"$set": changes})
                print(f"Admin account updated: {email}")
        _admin_ready = True
    except PyMongoError as exc:
        logger.warning("Could not prepare the admin account yet: %s", exc)


def ensure_ready() -> bool:
    """Indexes + admin account. Safe to call often; returns False while MongoDB is unreachable."""
    ok = ensure_indexes()
    if ok:
        ensure_admin()
    return ok
