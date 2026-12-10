"""Wellness posts for logged-in users, plus the public media (uploaded pictures) endpoint."""
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Response

import database as mongo
from common import get_current_user, object_id
from content import public_post

router = APIRouter(prefix="/posts", tags=["posts"])
media_router = APIRouter(tags=["media"])


@router.get("")
def list_posts(category: Optional[str] = None, user: dict = Depends(get_current_user)):
    query: dict = {"published": True}
    if category in ("exercise", "sport", "nutrition"):
        query["category"] = category
    docs = mongo.posts.find(query).sort("createdAt", -1).limit(100)
    return [public_post(d) for d in docs]


@router.get("/{post_id}")
def get_post(post_id: str, user: dict = Depends(get_current_user)):
    doc = mongo.posts.find_one({"_id": object_id(post_id), "published": True})
    if doc is None:
        raise HTTPException(status_code=404, detail="This post does not exist or is not published.")
    return public_post(doc)


@router.post("/{post_id}/view")
def count_view(post_id: str, user: dict = Depends(get_current_user)):
    mongo.posts.update_one({"_id": object_id(post_id), "published": True}, {"$inc": {"views": 1}})
    return {"ok": True}


@media_router.get("/media/{media_id}")
def get_media(media_id: str):
    doc = mongo.media.find_one({"_id": object_id(media_id)})
    if doc is None:
        raise HTTPException(status_code=404, detail="Picture not found.")
    return Response(
        content=bytes(doc["data"]),
        media_type=doc["contentType"],
        headers={
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-Content-Type-Options": "nosniff",
            "Cross-Origin-Resource-Policy": "cross-origin",
        },
    )

