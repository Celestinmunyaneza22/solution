"""Visitor tracking (anonymous) and the statistics shown in the admin panel."""
import os
import re
import time
from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone
from typing import Optional
from urllib.parse import urlparse

from fastapi import APIRouter, Request
from pydantic import BaseModel, Field

import database as mongo
from common import iso

router = APIRouter(prefix="/visits", tags=["visits"])

BOT = re.compile(r"bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|whatsapp|telegram", re.I)
_recent: dict[str, deque] = defaultdict(deque)


def _tz_offset() -> timedelta:
    raw = os.getenv("TZ_OFFSET", "+02:00").strip()
    match = re.match(r"^([+-])(\d{1,2}):?(\d{2})?$", raw)
    if not match:
        return timedelta(hours=2)
    delta = timedelta(hours=int(match.group(2)), minutes=int(match.group(3) or 0))
    return -delta if match.group(1) == "-" else delta


def _tz_string() -> str:
    total = int(_tz_offset().total_seconds() // 60)
    sign = "+" if total >= 0 else "-"
    total = abs(total)
    return f"{sign}{total // 60:02d}:{total % 60:02d}"


def _rate_limited(key: str, limit: int = 60, window: int = 60) -> bool:
    now = time.time()
    bucket = _recent[key]
    while bucket and bucket[0] < now - window:
        bucket.popleft()
    if len(bucket) >= limit:
        return True
    bucket.append(now)
    return False


class VisitIn(BaseModel):
    visitorId: str = Field(pattern=r"^[A-Za-z0-9-]{8,64}$")
    path: str = Field(default="/", max_length=200)
    referrer: str = Field(default="", max_length=500)


@router.post("")
def record_visit(data: VisitIn, request: Request):
    """Called once per browser session. Stores no IP address and no personal data."""
    agent = request.headers.get("user-agent", "")
    client_ip = request.client.host if request.client else "unknown"
    if BOT.search(agent) or _rate_limited(client_ip):
        return {"ok": True, "counted": False}

    lowered = agent.lower()
    if "ipad" in lowered or "tablet" in lowered:
        device = "tablet"
    elif "mobi" in lowered or "android" in lowered or "iphone" in lowered:
        device = "mobile"
    else:
        device = "desktop"

    referrer = ""
    if data.referrer:
        try:
            host = (urlparse(data.referrer).hostname or "").lower()
            referrer = re.sub(r"^www\.", "", host)
        except ValueError:
            referrer = ""

    mongo.ensure_ready()
    mongo.visits.insert_one({
        "visitorId": data.visitorId,
        "path": data.path if data.path.startswith("/") else "/",
        "referrer": referrer,
        "device": device,
        "createdAt": datetime.now(timezone.utc),
    })
    return {"ok": True, "counted": True}


def _unique_since(since: Optional[datetime]) -> int:
    pipeline: list[dict] = []
    if since is not None:
        pipeline.append({"$match": {"createdAt": {"$gte": since}}})
    pipeline += [{"$group": {"_id": "$visitorId"}}, {"$count": "n"}]
    result = list(mongo.visits.aggregate(pipeline))
    return int(result[0]["n"]) if result else 0


def _top(field: str, match: dict, limit: int = 6) -> list[dict]:
    pipeline = [
        {"$match": match},
        {"$group": {"_id": f"${field}", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": limit},
    ]
    return [{"name": row["_id"], "count": row["count"]} for row in mongo.visits.aggregate(pipeline)]


def build_stats(days: int = 30) -> dict:
    offset = _tz_offset()
    now = datetime.now(timezone.utc)
    local_now = now + offset
    local_midnight = local_now.replace(hour=0, minute=0, second=0, microsecond=0)

    def since_utc(back_days: int) -> datetime:
        return local_midnight - timedelta(days=back_days) - offset

    window_start = since_utc(days - 1)
    rows = mongo.visits.aggregate([
        {"$match": {"createdAt": {"$gte": window_start}}},
        {"$group": {
            "_id": {"day": {"$dateToString": {"format": "%Y-%m-%d", "date": "$createdAt", "timezone": _tz_string()}},
                    "v": "$visitorId"},
            "n": {"$sum": 1},
        }},
        {"$group": {"_id": "$_id.day", "visits": {"$sum": "$n"}, "unique": {"$sum": 1}}},
    ])
    by_day = {row["_id"]: row for row in rows}
    series = []
    for i in range(days - 1, -1, -1):
        key = (local_now - timedelta(days=i)).strftime("%Y-%m-%d")
        row = by_day.get(key, {})
        series.append({"day": key, "visits": int(row.get("visits", 0)), "unique": int(row.get("unique", 0))})

    total_visits = mongo.visits.count_documents({})
    devices = {row["name"]: row["count"] for row in _top("device", {}, 3)}
    direct = mongo.visits.count_documents({"referrer": ""})

    users_filter = {"role": {"$ne": "admin"}}
    recent_users = [
        {"name": u["name"], "email": u["email"], "createdAt": iso(u["createdAt"])}
        for u in mongo.users.find(users_filter).sort("createdAt", -1).limit(8)
    ]
    top_posts = [
        {"id": str(p["_id"]), "title": p["title"], "category": p["category"], "views": int(p.get("views", 0)), "published": bool(p.get("published"))}
        for p in mongo.posts.find({}).sort("views", -1).limit(5)
    ]

    return {
        "totals": {
            "visits": total_visits,
            "uniqueVisitors": _unique_since(None),
            "today": series[-1]["visits"] if series else 0,
            "last7Visits": sum(d["visits"] for d in series[-7:]),
            "last7Unique": _unique_since(since_utc(6)),
            "last30Visits": sum(d["visits"] for d in series),
            "last30Unique": _unique_since(since_utc(days - 1)),
            "users": mongo.users.count_documents(users_filter),
            "newUsers7": mongo.users.count_documents({**users_filter, "createdAt": {"$gte": since_utc(6)}}),
            "assessments": mongo.assessments.count_documents({}),
            "posts": mongo.posts.count_documents({}),
            "publishedPosts": mongo.posts.count_documents({"published": True}),
            "postViews": sum(int(p.get("views", 0)) for p in mongo.posts.find({}, {"views": 1})),
        },
        "series": series,
        "devices": devices,
        "referrers": _top("referrer", {"referrer": {"$ne": ""}}),
        "direct": direct,
        "pages": _top("path", {}),
        "recentUsers": recent_users,
        "topPosts": top_posts,
        "timezone": _tz_string(),
    }
