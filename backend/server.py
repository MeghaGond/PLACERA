"""PLACERA — Smart Placement Management System (FastAPI)."""
from dotenv import load_dotenv
from pathlib import Path
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import logging
from fastapi import FastAPI, APIRouter
from starlette.middleware.cors import CORSMiddleware

from database import init_db, close_db, create_indexes, get_db
from auth import hash_password, verify_password
from datetime import datetime, timezone
import uuid

# Route modules
from routes.auth_routes import router as auth_router
from routes.user_routes import router as user_router
from routes.job_routes import router as job_router
from routes.referral_routes import router as referral_router
from routes.drive_routes import router as drive_router
from routes.attendance_routes import router as attendance_router
from routes.analytics_routes import router as analytics_router

app = FastAPI(title="PLACERA API", version="1.1.0")
api_router = APIRouter(prefix="/api")


@api_router.get("/")
async def root():
    return {"app": "PLACERA", "status": "ok"}


# Mount all sub-routers under /api
api_router.include_router(auth_router)
api_router.include_router(user_router)
api_router.include_router(job_router)
api_router.include_router(referral_router)
api_router.include_router(drive_router)
api_router.include_router(attendance_router)
api_router.include_router(analytics_router)

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
logger = logging.getLogger(__name__)


async def seed_admin():
    db = get_db()
    admin_email = os.environ["ADMIN_EMAIL"].lower()
    admin_password = os.environ["ADMIN_PASSWORD"]

    # Remove previously seeded placeholder admin accounts
    await db.users.delete_many({"role": "admin", "email": {"$ne": admin_email}})

    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "role": "admin",
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "name": "Placement Officer",
            "designation": "Head of Placements",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info(f"Seeded admin: {admin_email}")
    else:
        updates = {}
        # An account with this email may exist from before (e.g. registered as
        # student) — promote it to admin so the owner can log in as admin.
        if existing.get("role") != "admin":
            updates["role"] = "admin"
            updates["designation"] = "Head of Placements"
        if not verify_password(admin_password, existing.get("password_hash", "")):
            updates["password_hash"] = hash_password(admin_password)
        if updates:
            await db.users.update_one({"email": admin_email}, {"$set": updates})
            logger.info(f"Admin account synced/promoted: {admin_email}")


@app.on_event("startup")
async def startup():
    init_db()
    await create_indexes()
    await seed_admin()

    # Object storage (resumes + referral chat files)
    try:
        from storage import init_storage
        init_storage()
        logger.info("Object storage initialized")
    except Exception as e:
        logger.error(f"Object storage init failed: {e}")

    # One-time cleanup of legacy fake seed data
    from import_dataset import migrate_remove_fake_data, import_student_dataset
    await migrate_remove_fake_data()

    # Import official student eligibility dataset (idempotent)
    await import_student_dataset()

    # Alumni are not part of the dataset — keep the 10 seeded alumni
    from seed import seed_alumni
    await seed_alumni()


@app.on_event("shutdown")
async def shutdown():
    await close_db()
