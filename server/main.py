"""FastAPI service for the Wellnest BMI application.

Features: user accounts (register / login / logout) stored in MongoDB, per-user
assessment history stored in MongoDB, and an experimental Random Forest BMI estimate.

IMPORTANT: The bundled Random Forest was trained on synthetic demonstration data.
Its output is not clinically validated and must not be used for diagnosis or treatment.
"""
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")  # must run before importing modules that read env vars

import os  # noqa: E402
import re  # noqa: E402
from contextlib import asynccontextmanager  # noqa: E402
from datetime import datetime, timezone  # noqa: E402
from typing import Literal, Optional  # noqa: E402

import joblib  # noqa: E402
import pandas as pd  # noqa: E402
from fastapi import Depends, FastAPI, HTTPException, Request  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402
from fastapi.responses import JSONResponse  # noqa: E402
from pydantic import BaseModel, Field, field_validator  # noqa: E402
from pymongo.errors import DuplicateKeyError, PyMongoError  # noqa: E402

import admin  # noqa: E402
import analytics  # noqa: E402
import database as mongo  # noqa: E402
import posts  # noqa: E402
from common import (  # noqa: E402
    get_current_user,
    iso,
    login_limiter,
    public_user,
    registration_open,
    too_many_attempts,
)
from security import DUMMY_HASH, create_token, hash_password, verify_password  # noqa: E402

MODEL_PATH = BASE_DIR / "model.pkl"
MAX_HISTORY = 100
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
Category = Literal["Underweight", "Healthy", "Overweight", "Obese"]

if not MODEL_PATH.exists():
    raise RuntimeError(f"Machine-learning model not found at {MODEL_PATH}")

model = joblib.load(MODEL_PATH)


@asynccontextmanager
async def lifespan(_: FastAPI):
    if mongo.ensure_ready():
        print(f"MongoDB connected: {mongo.MONGODB_URI} / database '{mongo.MONGODB_DB}'")
    else:
        print("WARNING: MongoDB is not reachable. Start MongoDB or fix MONGODB_URI in server/.env")
    yield


app = FastAPI(
    title="Wellnest BMI API",
    description="Accounts, assessment history, wellness posts, visitor statistics (MongoDB) and an experimental lifestyle-based ML estimate.",
    version="3.0.0",
    lifespan=lifespan,
)


# Registered BEFORE the CORS middleware so that CORS headers are also added to these responses.
@app.middleware("http")
async def database_errors(request: Request, call_next):
    try:
        return await call_next(request)
    except PyMongoError:
        return JSONResponse(
            status_code=503,
            content={"detail": "The database is unavailable. Make sure MongoDB is running."},
        )


origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)

app.include_router(analytics.router)
app.include_router(posts.router)
app.include_router(posts.media_router)
app.include_router(admin.auth_router)
app.include_router(admin.router)


# ---------------------------------------------------------------- schemas
class RegisterData(BaseModel):
    name: str = Field(min_length=2, max_length=60)
    email: str = Field(max_length=254)
    password: str = Field(min_length=8, max_length=72)

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        value = " ".join(value.split())
        if len(value) < 2:
            raise ValueError("Name must contain at least 2 characters.")
        return value

    @field_validator("email")
    @classmethod
    def clean_email(cls, value: str) -> str:
        value = value.strip().lower()
        if not EMAIL_RE.match(value):
            raise ValueError("Enter a valid e-mail address.")
        return value

    @field_validator("password")
    @classmethod
    def check_password(cls, value: str) -> str:
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Password is too long (maximum 72 bytes).")
        return value


class LoginData(BaseModel):
    email: str = Field(max_length=254)
    password: str = Field(min_length=1, max_length=200)

    @field_validator("email")
    @classmethod
    def clean_email(cls, value: str) -> str:
        return value.strip().lower()


class AssessmentIn(BaseModel):
    bmi: float = Field(gt=0, le=100)
    category: Category
    predicted: Optional[float] = Field(default=None, ge=0, le=100)
    predictedCategory: Optional[Category] = None
    source: Literal["calculated", "ml"]


class UserData(BaseModel):
    weight: float = Field(gt=20, le=350, description="Weight in kilograms")
    height: float = Field(gt=0.8, le=2.5, description="Height in metres")
    age: int = Field(ge=16, le=100)
    calories: float = Field(ge=500, le=7000, description="Estimated daily calories")
    exercise: float = Field(ge=0, le=40, description="Weekly exercise hours")
    sleep: float = Field(ge=1, le=18, description="Daily sleep hours")
    stress: float = Field(ge=1, le=10, description="Self-reported stress on a 1–10 scale")


# ---------------------------------------------------------------- helpers
def public_assessment(doc: dict) -> dict:
    item = {
        "id": str(doc["_id"]),
        "date": iso(doc["date"]),
        "bmi": doc["bmi"],
        "category": doc["category"],
        "source": doc["source"],
    }
    if doc.get("predicted") is not None:
        item["predicted"] = doc["predicted"]
    if doc.get("predictedCategory"):
        item["predictedCategory"] = doc["predictedCategory"]
    return item


def bmi_category(value: float) -> str:
    if value < 18.5:
        return "Underweight"
    if value < 25:
        return "Healthy"
    if value < 30:
        return "Overweight"
    return "Obese"


# ---------------------------------------------------------------- public routes
@app.get("/")
def root():
    return {"name": "Wellnest BMI API", "docs": "/docs", "health": "/health"}


@app.get("/settings")
def public_settings():
    return {"registrationOpen": registration_open()}


@app.get("/health")
def health():
    db_ok = mongo.ping()
    if db_ok:
        mongo.ensure_ready()
    return {
        "status": "ok",
        "service": "wellnest-bmi-api",
        "model_loaded": model is not None,
        "database": "connected" if db_ok else "unavailable",
    }


# ---------------------------------------------------------------- auth routes
@app.post("/auth/register", status_code=201)
def register(data: RegisterData):
    if not mongo.ensure_ready():
        raise HTTPException(status_code=503, detail="The database is unavailable. Make sure MongoDB is running.")
    if not registration_open():
        raise HTTPException(status_code=403, detail="New registrations are closed at the moment.")
    doc = {
        "name": data.name,
        "email": data.email,
        "passwordHash": hash_password(data.password),
        "role": "user",
        "createdAt": datetime.now(timezone.utc),
    }
    try:
        result = mongo.users.insert_one(doc)
    except DuplicateKeyError:
        raise HTTPException(status_code=409, detail="An account with this e-mail already exists.")
    doc["_id"] = result.inserted_id
    return {"token": create_token(str(result.inserted_id)), "user": public_user(doc)}


@app.post("/auth/login")
def login(data: LoginData, request: Request):
    key = f"{request.client.host if request.client else 'unknown'}:{data.email}"
    if login_limiter.blocked(key):
        raise too_many_attempts()
    mongo.ensure_ready()
    user = mongo.users.find_one({"email": data.email})
    if user is None:
        verify_password(data.password, DUMMY_HASH)  # keeps timing similar for unknown e-mails
        login_limiter.fail(key)
        raise HTTPException(status_code=401, detail="Invalid e-mail or password.")
    if not verify_password(data.password, user["passwordHash"]):
        login_limiter.fail(key)
        raise HTTPException(status_code=401, detail="Invalid e-mail or password.")
    if user.get("role") == "admin":
        raise HTTPException(status_code=403, detail="Administrator accounts sign in on the admin page: /admin/login")
    if user.get("disabled"):
        raise HTTPException(status_code=403, detail="This account has been suspended. Please contact the administrator.")
    login_limiter.reset(key)
    mongo.users.update_one({"_id": user["_id"]}, {"$set": {"lastLoginAt": datetime.now(timezone.utc)}})
    return {"token": create_token(str(user["_id"])), "user": public_user(user)}


@app.get("/auth/me")
def me(user: dict = Depends(get_current_user)):
    return {"user": public_user(user), "assessmentCount": mongo.assessments.count_documents({"userId": user["_id"]})}


@app.post("/auth/logout")
def logout(user: dict = Depends(get_current_user)):
    token = user["_token"]
    mongo.revoked_tokens.update_one(
        {"jti": token["jti"]},
        {"$set": {"expiresAt": datetime.fromtimestamp(token["exp"], tz=timezone.utc)}},
        upsert=True,
    )
    return {"message": "Logged out."}


# ---------------------------------------------------------------- assessments
@app.get("/assessments")
def list_assessments(user: dict = Depends(get_current_user)):
    cursor = mongo.assessments.find({"userId": user["_id"]}).sort("date", -1).limit(MAX_HISTORY)
    return [public_assessment(doc) for doc in cursor]


@app.post("/assessments", status_code=201)
def create_assessment(data: AssessmentIn, user: dict = Depends(get_current_user)):
    doc = {
        "userId": user["_id"],
        "date": datetime.now(timezone.utc),
        "bmi": round(data.bmi, 2),
        "category": data.category,
        "source": data.source,
    }
    if data.predicted is not None:
        doc["predicted"] = round(data.predicted, 2)
    if data.predictedCategory:
        doc["predictedCategory"] = data.predictedCategory
    result = mongo.assessments.insert_one(doc)
    doc["_id"] = result.inserted_id

    # Keep only the most recent MAX_HISTORY assessments for each user.
    old = [d["_id"] for d in mongo.assessments.find({"userId": user["_id"]}, {"_id": 1}).sort("date", -1).skip(MAX_HISTORY)]
    if old:
        mongo.assessments.delete_many({"_id": {"$in": old}})
    return public_assessment(doc)


@app.delete("/assessments")
def clear_assessments(user: dict = Depends(get_current_user)):
    result = mongo.assessments.delete_many({"userId": user["_id"]})
    return {"deleted": result.deleted_count}


# ---------------------------------------------------------------- prediction
@app.post("/predict")
def predict(data: UserData, user: dict = Depends(get_current_user)):
    current_bmi = data.weight / (data.height ** 2)
    features = pd.DataFrame([[
        data.weight,
        data.height,
        data.age,
        data.calories,
        data.exercise,
        data.sleep,
        data.stress,
    ]], columns=["weight", "height", "age", "calories", "exercise", "sleep", "stress"])

    try:
        estimate = float(model.predict(features)[0])
    except Exception as exc:  # surface a safe API error; details remain in server logs
        raise HTTPException(status_code=500, detail="The prediction model could not process this request.") from exc

    # BMI cannot be negative; this guard only protects the API from malformed model output.
    estimate = max(0.0, estimate)
    return {
        "bmi": round(current_bmi, 2),
        "current_category": bmi_category(current_bmi),
        "future_bmi": round(estimate, 2),
        "risk_category": bmi_category(estimate),
        "prediction_horizon": "Experimental estimate; the original project labels this as 1 year",
        "disclaimer": (
            "This is an experimental estimate from a Random Forest trained on synthetic demonstration data. "
            "It is not a clinically validated forecast, diagnosis, or medical recommendation."
        ),
    }
