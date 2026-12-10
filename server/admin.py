"""Administrator API: separate login, user management (CRUD), posts, pictures, activity log and settings."""
import math
import re
from datetime import datetime, timezone
from typing import Literal, Optional

from bson import Binary
from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, UploadFile
from pydantic import BaseModel, Field, field_validator
from pymongo.errors import DuplicateKeyError

import database as mongo
from analytics import build_stats
from common import (
    audit,
    iso,
    login_limiter,
    normalize_email,
    normalize_name,
    object_id,
    public_user,
    require_admin,
    too_many_attempts,
    unauthorized,
    validate_password,
)
from content import PostIn, media_ids, public_post
from security import DUMMY_HASH, create_token, hash_password, verify_password

# Login is public (it is how an administrator gets a token); everything else needs an admin token.
auth_router = APIRouter(prefix="/admin", tags=["admin"])
router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_admin)])

MAX_IMAGE_BYTES = 3 * 1024 * 1024
Role = Literal["user", "admin"]


# ---------------------------------------------------------------- schemas
class AdminLogin(BaseModel):
    email: str = Field(max_length=254)
    password: str = Field(min_length=1, max_length=200)

    @field_validator("email")
    @classmethod
    def clean_email(cls, value: str) -> str:
        return value.strip().lower()


class UserCreate(BaseModel):
    name: str = Field(min_length=2, max_length=60)
    email: str = Field(max_length=254)
    password: str = Field(min_length=8, max_length=72)
    role: Role = "user"

    @field_validator("name")
    @classmethod
    def _name(cls, value: str) -> str:
        return normalize_name(value)

    @field_validator("email")
    @classmethod
    def _email(cls, value: str) -> str:
        return normalize_email(value)

    @field_validator("password")
    @classmethod
    def _password(cls, value: str) -> str:
        return validate_password(value)


class UserUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=60)
    email: Optional[str] = Field(default=None, max_length=254)
    role: Optional[Role] = None
    disabled: Optional[bool] = None
    password: Optional[str] = Field(default=None, max_length=72)  # a new password; empty = keep the current one

    @field_validator("name")
    @classmethod
    def _name(cls, value: Optional[str]) -> Optional[str]:
        return normalize_name(value) if value is not None else None

    @field_validator("email")
    @classmethod
    def _email(cls, value: Optional[str]) -> Optional[str]:
        return normalize_email(value) if value is not None else None

    @field_validator("password")
    @classmethod
    def _password(cls, value: Optional[str]) -> Optional[str]:
        return validate_password(value) if value else None


class SettingsIn(BaseModel):
    registrationOpen: bool


# ---------------------------------------------------------------- helpers
def _admin_user(doc: dict, assessment_count: int = 0) -> dict:
    return {
        **public_user(doc),
        "disabled": bool(doc.get("disabled")),
        "lastLoginAt": iso(doc["lastLoginAt"]) if doc.get("lastLoginAt") else None,
        "assessmentCount": assessment_count,
    }


def _assessment(doc: dict) -> dict:
    item = {"id": str(doc["_id"]), "date": iso(doc["date"]), "bmi": doc["bmi"], "category": doc["category"], "source": doc["source"]}
    if doc.get("predicted") is not None:
        item["predicted"] = doc["predicted"]
    if doc.get("predictedCategory"):
        item["predictedCategory"] = doc["predictedCategory"]
    return item


def _no_other_active_admin(exclude_id) -> bool:
    return mongo.users.count_documents({"role": "admin", "disabled": {"$ne": True}, "_id": {"$ne": exclude_id}}) == 0


def _sniff_image(data: bytes) -> Optional[str]:
    """Detects the real image type from the file's first bytes (the browser's label is not trusted)."""
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if data[:6] in (b"GIF87a", b"GIF89a"):
        return "image/gif"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return None


def _delete_media(ids: set[str]) -> None:
    for media_id in ids:
        mongo.media.delete_one({"_id": object_id(media_id)})


# ---------------------------------------------------------------- admin login (separate from user login)
@auth_router.post("/login")
def admin_login(data: AdminLogin, request: Request):
    key = f"{request.client.host if request.client else 'unknown'}:{data.email}"
    if login_limiter.blocked(key):
        raise too_many_attempts()
    mongo.ensure_ready()

    user = mongo.users.find_one({"email": data.email})
    valid = False
    if user is not None:
        valid = verify_password(data.password, user["passwordHash"])
    else:
        verify_password(data.password, DUMMY_HASH)  # keeps timing similar for unknown e-mails
    if not valid or user is None or user.get("role") != "admin" or user.get("disabled"):
        login_limiter.fail(key)
        audit(None, "admin.login_failed", data.email)
        raise unauthorized("Invalid administrator e-mail or password.")

    login_limiter.reset(key)
    mongo.users.update_one({"_id": user["_id"]}, {"$set": {"lastLoginAt": datetime.now(timezone.utc)}})
    audit(user, "admin.login")
    return {"token": create_token(str(user["_id"]), "admin"), "user": public_user(user)}


@router.get("/me")
def admin_me(admin: dict = Depends(require_admin)):
    return {"user": public_user(admin)}


@router.post("/logout")
def admin_logout(admin: dict = Depends(require_admin)):
    token = admin["_token"]
    mongo.revoked_tokens.update_one(
        {"jti": token["jti"]},
        {"$set": {"expiresAt": datetime.fromtimestamp(token["exp"], tz=timezone.utc)}},
        upsert=True,
    )
    audit(admin, "admin.logout")
    return {"message": "Logged out."}


# ---------------------------------------------------------------- statistics
@router.get("/stats")
def stats():
    return build_stats()


# ---------------------------------------------------------------- users (CRUD)
@router.get("/users")
def list_users(
    search: str = "",
    role: str = "",
    status: str = "",
    page: int = Query(1, ge=1),
    limit: int = Query(15, ge=1, le=50),
):
    query: dict = {}
    text = search.strip()
    if text:
        pattern = {"$regex": re.escape(text), "$options": "i"}
        query["$or"] = [{"name": pattern}, {"email": pattern}]
    if role == "admin":
        query["role"] = "admin"
    elif role == "user":
        query["role"] = {"$ne": "admin"}
    if status == "disabled":
        query["disabled"] = True
    elif status == "active":
        query["disabled"] = {"$ne": True}

    total = mongo.users.count_documents(query)
    docs = list(mongo.users.find(query).sort("createdAt", -1).skip((page - 1) * limit).limit(limit))
    counts = {
        row["_id"]: row["n"]
        for row in mongo.assessments.aggregate([
            {"$match": {"userId": {"$in": [d["_id"] for d in docs]}}},
            {"$group": {"_id": "$userId", "n": {"$sum": 1}}},
        ])
    }
    return {
        "items": [_admin_user(d, counts.get(d["_id"], 0)) for d in docs],
        "total": total,
        "page": page,
        "pages": max(1, math.ceil(total / limit)),
    }


@router.post("/users", status_code=201)
def create_user(data: UserCreate, admin: dict = Depends(require_admin)):
    if not mongo.ensure_ready():
        raise HTTPException(status_code=503, detail="The database is unavailable. Make sure MongoDB is running.")
    doc = {
        "name": data.name,
        "email": data.email,
        "passwordHash": hash_password(data.password),
        "role": data.role,
        "disabled": False,
        "createdAt": datetime.now(timezone.utc),
    }
    try:
        result = mongo.users.insert_one(doc)
    except DuplicateKeyError:
        raise HTTPException(status_code=409, detail="An account with this e-mail already exists.")
    doc["_id"] = result.inserted_id
    audit(admin, "user.create", data.email, f"role: {data.role}")
    return _admin_user(doc)


@router.get("/users/{user_id}")
def get_user(user_id: str):
    doc = mongo.users.find_one({"_id": object_id(user_id)})
    if doc is None:
        raise HTTPException(status_code=404, detail="User not found.")
    count = mongo.assessments.count_documents({"userId": doc["_id"]})
    recent = mongo.assessments.find({"userId": doc["_id"]}).sort("date", -1).limit(50)
    return {**_admin_user(doc, count), "assessments": [_assessment(a) for a in recent]}


@router.put("/users/{user_id}")
def update_user(user_id: str, data: UserUpdate, admin: dict = Depends(require_admin)):
    oid = object_id(user_id)
    target = mongo.users.find_one({"_id": oid})
    if target is None:
        raise HTTPException(status_code=404, detail="User not found.")
    is_self = oid == admin["_id"]

    changes: dict = {}
    notes: list[str] = []
    end_sessions = False

    if data.name is not None and data.name != target["name"]:
        changes["name"] = data.name
        notes.append("name")
    if data.email is not None and data.email != target["email"]:
        if is_self:
            raise HTTPException(status_code=400, detail="Change your own e-mail in server/.env (ADMIN_EMAIL).")
        changes["email"] = data.email
        notes.append("e-mail")

    if data.role is not None and data.role != target.get("role", "user"):
        if is_self:
            raise HTTPException(status_code=400, detail="You cannot change your own role.")
        if target.get("role") == "admin" and _no_other_active_admin(oid):
            raise HTTPException(status_code=400, detail="There must be at least one active administrator.")
        changes["role"] = data.role
        notes.append(f"role → {data.role}")
        end_sessions = True

    if data.disabled is not None and data.disabled != bool(target.get("disabled")):
        if is_self:
            raise HTTPException(status_code=400, detail="You cannot suspend your own account.")
        if data.disabled and target.get("role") == "admin" and _no_other_active_admin(oid):
            raise HTTPException(status_code=400, detail="There must be at least one active administrator.")
        changes["disabled"] = data.disabled
        notes.append("suspended" if data.disabled else "re-activated")
        end_sessions = end_sessions or data.disabled

    if data.password:
        if is_self:
            raise HTTPException(status_code=400, detail="Change your own password in server/.env (ADMIN_PASSWORD).")
        changes["passwordHash"] = hash_password(data.password)
        notes.append("password reset")
        end_sessions = True

    if not changes:
        return _admin_user(target, mongo.assessments.count_documents({"userId": oid}))
    if end_sessions:
        changes["tokensValidAfter"] = datetime.now(timezone.utc)
    try:
        mongo.users.update_one({"_id": oid}, {"$set": changes})
    except DuplicateKeyError:
        raise HTTPException(status_code=409, detail="Another account already uses this e-mail.")

    updated = mongo.users.find_one({"_id": oid})
    audit(admin, "user.update", updated["email"], ", ".join(notes))
    return _admin_user(updated, mongo.assessments.count_documents({"userId": oid}))


@router.post("/users/{user_id}/sign-out")
def sign_out_user(user_id: str, admin: dict = Depends(require_admin)):
    """Ends every active session of this account (they have to log in again)."""
    oid = object_id(user_id)
    target = mongo.users.find_one({"_id": oid})
    if target is None:
        raise HTTPException(status_code=404, detail="User not found.")
    if oid == admin["_id"]:
        raise HTTPException(status_code=400, detail="Use the Log out button to end your own session.")
    mongo.users.update_one({"_id": oid}, {"$set": {"tokensValidAfter": datetime.now(timezone.utc)}})
    audit(admin, "user.sign_out", target["email"])
    return {"ok": True}


@router.delete("/users/{user_id}")
def delete_user(user_id: str, admin: dict = Depends(require_admin)):
    oid = object_id(user_id)
    target = mongo.users.find_one({"_id": oid})
    if target is None:
        raise HTTPException(status_code=404, detail="User not found.")
    if oid == admin["_id"]:
        raise HTTPException(status_code=400, detail="You cannot delete your own account.")
    if target.get("role") == "admin" and _no_other_active_admin(oid):
        raise HTTPException(status_code=400, detail="There must be at least one active administrator.")
    removed = mongo.assessments.delete_many({"userId": oid}).deleted_count
    mongo.users.delete_one({"_id": oid})
    audit(admin, "user.delete", target["email"], f"{removed} assessments removed")
    return {"deleted": True, "assessmentsRemoved": removed}


@router.delete("/users/{user_id}/assessments")
def clear_user_assessments(user_id: str, admin: dict = Depends(require_admin)):
    oid = object_id(user_id)
    target = mongo.users.find_one({"_id": oid})
    if target is None:
        raise HTTPException(status_code=404, detail="User not found.")
    removed = mongo.assessments.delete_many({"userId": oid}).deleted_count
    audit(admin, "assessments.clear", target["email"], f"{removed} removed")
    return {"deleted": removed}


@router.delete("/assessments/{assessment_id}")
def delete_assessment(assessment_id: str, admin: dict = Depends(require_admin)):
    doc = mongo.assessments.find_one({"_id": object_id(assessment_id)})
    if doc is None:
        raise HTTPException(status_code=404, detail="Assessment not found.")
    mongo.assessments.delete_one({"_id": doc["_id"]})
    owner = mongo.users.find_one({"_id": doc["userId"]}, {"email": 1})
    audit(admin, "assessment.delete", owner["email"] if owner else "", f"BMI {doc.get('bmi')}")
    return {"deleted": True}


# ---------------------------------------------------------------- posts
@router.get("/posts")
def all_posts():
    return [public_post(d) for d in mongo.posts.find({}).sort("createdAt", -1)]


@router.get("/posts/{post_id}")
def one_post(post_id: str):
    doc = mongo.posts.find_one({"_id": object_id(post_id)})
    if doc is None:
        raise HTTPException(status_code=404, detail="Post not found.")
    return public_post(doc)


@router.post("/posts", status_code=201)
def create_post(data: PostIn, admin: dict = Depends(require_admin)):
    now = datetime.now(timezone.utc)
    doc = {**data.model_dump(), "views": 0, "createdAt": now, "updatedAt": now}
    result = mongo.posts.insert_one(doc)
    doc["_id"] = result.inserted_id
    audit(admin, "post.create", data.title, "published" if data.published else "draft")
    return public_post(doc)


@router.put("/posts/{post_id}")
def update_post(post_id: str, data: PostIn, admin: dict = Depends(require_admin)):
    oid = object_id(post_id)
    old = mongo.posts.find_one({"_id": oid})
    if old is None:
        raise HTTPException(status_code=404, detail="Post not found.")
    changes = {**data.model_dump(), "updatedAt": datetime.now(timezone.utc)}
    mongo.posts.update_one({"_id": oid}, {"$set": changes})
    # Remove uploaded pictures that this post no longer uses.
    _delete_media(media_ids(old.get("coverImage"), old.get("images", [])) - media_ids(data.coverImage, data.images))
    note = ""
    if bool(old.get("published")) != data.published:
        note = "published" if data.published else "unpublished"
    audit(admin, "post.update", data.title, note)
    return public_post(mongo.posts.find_one({"_id": oid}))


@router.delete("/posts/{post_id}")
def delete_post(post_id: str, admin: dict = Depends(require_admin)):
    oid = object_id(post_id)
    old = mongo.posts.find_one({"_id": oid})
    if old is None:
        raise HTTPException(status_code=404, detail="Post not found.")
    mongo.posts.delete_one({"_id": oid})
    _delete_media(media_ids(old.get("coverImage"), old.get("images", [])))
    audit(admin, "post.delete", old["title"])
    return {"deleted": True}


@router.post("/upload", status_code=201)
async def upload_picture(file: UploadFile = File(...), admin: dict = Depends(require_admin)):
    data = await file.read(MAX_IMAGE_BYTES + 1)
    if len(data) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="The picture is too large (maximum 3 MB).")
    content_type = _sniff_image(data)
    if content_type is None:
        raise HTTPException(status_code=415, detail="Only JPG, PNG, WEBP or GIF pictures are allowed.")
    result = mongo.media.insert_one({
        "data": Binary(data),
        "contentType": content_type,
        "size": len(data),
        "createdAt": datetime.now(timezone.utc),
    })
    audit(admin, "media.upload", str(result.inserted_id), f"{len(data) // 1024} KB")
    return {"url": f"/media/{result.inserted_id}"}


# ---------------------------------------------------------------- activity log and settings
@router.get("/activity")
def activity(limit: int = Query(100, ge=1, le=300)):
    rows = mongo.audit_logs.find({}).sort("at", -1).limit(limit)
    return [
        {"id": str(r["_id"]), "at": iso(r["at"]), "admin": r.get("admin", ""), "action": r["action"],
         "target": r.get("target", ""), "details": r.get("details", "")}
        for r in rows
    ]


@router.get("/settings")
def get_settings():
    doc = mongo.settings.find_one({"_id": "site"}) or {}
    return {"registrationOpen": bool(doc.get("registrationOpen", True))}


@router.put("/settings")
def save_settings(data: SettingsIn, admin: dict = Depends(require_admin)):
    mongo.settings.update_one({"_id": "site"}, {"$set": {"registrationOpen": data.registrationOpen}}, upsert=True)
    audit(admin, "settings.update", "registration", "open" if data.registrationOpen else "closed")
    return {"registrationOpen": data.registrationOpen}
