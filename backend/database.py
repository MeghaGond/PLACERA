"""MongoDB connection singleton."""
import os
from motor.motor_asyncio import AsyncIOMotorClient

_client: AsyncIOMotorClient = None
_db = None


def init_db():
    global _client, _db
    _client = AsyncIOMotorClient(os.environ["MONGO_URL"])
    _db = _client[os.environ["DB_NAME"]]
    return _db


def get_db():
    if _db is None:
        return init_db()
    return _db


async def close_db():
    if _client:
        _client.close()


async def create_indexes():
    db = get_db()
    await db.users.create_index("email", unique=True)
    await db.users.create_index("role")
    await db.jobs.create_index("status")
    await db.applications.create_index([("student_id", 1), ("job_id", 1)], unique=True)
    await db.attendance.create_index([("student_id", 1), ("drive_id", 1)], unique=True)
    # Dataset-driven registration allowlist
    await db.student_allowlist.create_index("email", unique=True)
    await db.student_allowlist.create_index("usn", unique=True)
    # Referral chat
    await db.referral_messages.create_index("referral_id")
