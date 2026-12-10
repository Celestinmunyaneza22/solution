"""Validation and serialization for wellness posts (exercise, sport and nutrition guides)."""
import re
from typing import Literal, Optional
from urllib.parse import parse_qs, urlparse

from pydantic import BaseModel, Field, field_validator, model_validator

from common import iso

Category = Literal["exercise", "sport", "nutrition"]

VIDEO_ID = re.compile(r"^[A-Za-z0-9_-]{11}$")
LIST_ID = re.compile(r"^[A-Za-z0-9_-]{10,60}$")
MEDIA_PATH = re.compile(r"^/media/[a-f0-9]{24}$")


def parse_youtube(value: str) -> Optional[tuple[str, str]]:
    """Returns ("video" | "playlist", id) for a YouTube link, or None."""
    try:
        url = urlparse(value.strip())
    except ValueError:
        return None
    if url.scheme not in ("http", "https") or not url.hostname:
        return None
    host = re.sub(r"^(www|m)\.", "", url.hostname.lower())
    parts = [p for p in url.path.split("/") if p]
    query = parse_qs(url.query)
    list_id = (query.get("list") or [""])[0]

    if host == "youtu.be":
        return ("video", parts[0]) if parts and VIDEO_ID.match(parts[0]) else None
    if host in ("youtube.com", "music.youtube.com", "youtube-nocookie.com"):
        v = (query.get("v") or [""])[0]
        if VIDEO_ID.match(v):
            return ("video", v)
        if len(parts) >= 2 and parts[0] == "embed" and parts[1] == "videoseries" and LIST_ID.match(list_id):
            return ("playlist", list_id)
        if len(parts) >= 2 and parts[0] in ("shorts", "embed", "live", "v") and VIDEO_ID.match(parts[1]):
            return ("video", parts[1])
        if parts and parts[0] == "playlist" and LIST_ID.match(list_id):
            return ("playlist", list_id)
    return None


def clean_http_url(value: str) -> Optional[str]:
    try:
        url = urlparse(value.strip())
    except ValueError:
        return None
    if url.scheme in ("http", "https") and url.hostname:
        return value.strip()
    return None


def clean_image(value: str) -> str:
    """An image is a file uploaded to this server (/media/<id>) or an external http(s) link."""
    value = (value or "").strip()
    if not value:
        return ""
    if MEDIA_PATH.match(value):
        return value
    if clean_http_url(value):
        return value
    raise ValueError("One of the picture links is not valid.")


def media_ids(*values) -> set[str]:
    ids: set[str] = set()
    for value in values:
        items = value if isinstance(value, list) else [value]
        for item in items:
            match = re.match(r"^/media/([a-f0-9]{24})$", str(item or ""))
            if match:
                ids.add(match.group(1))
    return ids


class LinkIn(BaseModel):
    label: str = Field(min_length=1, max_length=60)
    url: str = Field(max_length=500)

    @field_validator("label")
    @classmethod
    def strip_label(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Every link needs a label.")
        return value

    @field_validator("url")
    @classmethod
    def check_url(cls, value: str) -> str:
        cleaned = clean_http_url(value)
        if not cleaned:
            raise ValueError("A link is not a valid web address (use http or https).")
        return cleaned


class PostIn(BaseModel):
    title: str = Field(min_length=3, max_length=120)
    category: Category
    excerpt: str = Field(default="", max_length=300)
    content: str = Field(default="", max_length=20000)
    coverImage: str = Field(default="", max_length=600)
    images: list[str] = Field(default_factory=list, max_length=12)
    videos: list[str] = Field(default_factory=list, max_length=8)
    links: list[LinkIn] = Field(default_factory=list, max_length=10)
    published: bool = False

    @field_validator("title", "excerpt", "content")
    @classmethod
    def strip_text(cls, value: str) -> str:
        return value.strip()

    @field_validator("coverImage")
    @classmethod
    def check_cover(cls, value: str) -> str:
        return clean_image(value)

    @field_validator("images")
    @classmethod
    def check_images(cls, value: list[str]) -> list[str]:
        return [clean_image(v) for v in value if v.strip()]

    @field_validator("videos")
    @classmethod
    def check_videos(cls, value: list[str]) -> list[str]:
        cleaned = []
        for item in value:
            item = item.strip()
            if not item:
                continue
            if not parse_youtube(item):
                raise ValueError(f"This is not a valid YouTube link: {item}")
            cleaned.append(item)
        return cleaned

    @model_validator(mode="after")
    def not_empty(self):
        if not (self.content or self.videos or self.images or self.coverImage):
            raise ValueError("Add some content, a picture or a YouTube link.")
        return self


def public_post(doc: dict) -> dict:
    return {
        "id": str(doc["_id"]),
        "title": doc["title"],
        "category": doc["category"],
        "excerpt": doc.get("excerpt", ""),
        "content": doc.get("content", ""),
        "coverImage": doc.get("coverImage", ""),
        "images": doc.get("images", []),
        "videos": doc.get("videos", []),
        "links": doc.get("links", []),
        "published": bool(doc.get("published")),
        "views": int(doc.get("views", 0)),
        "createdAt": iso(doc["createdAt"]),
        "updatedAt": iso(doc.get("updatedAt", doc["createdAt"])),
    }
