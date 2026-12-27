"""Excel dataset import + one-time fake-data migration.

- Imports the official student eligibility list (Excel) into `student_allowlist`.
- Idempotent: uses $setOnInsert keyed on email, so restarts never duplicate.
- Migration: removes legacy fake seed data (studentN@canara.edu accounts and
  all fake jobs/drives/referrals/applications/attendance) exactly once.
"""
import math
import uuid
import logging
from pathlib import Path
from datetime import datetime, timezone

import pandas as pd

from database import get_db

logger = logging.getLogger(__name__)

DATASET_PATH = Path(__file__).parent / "data" / "eligibility_list.xlsx"

SEM_COLUMNS = ["I", "II", "III", "IV", "V", "VI"]


def _clean(v):
    if v is None:
        return None
    if isinstance(v, float) and math.isnan(v):
        return None
    s = str(v).strip()
    return s if s else None


def _to_float(v):
    s = _clean(v)
    if not s:
        return None
    try:
        return float(s)
    except ValueError:
        return None


async def import_student_dataset() -> int:
    """Import the Excel eligibility list into student_allowlist. Idempotent."""
    db = get_db()
    if not DATASET_PATH.exists():
        logger.warning(f"Dataset file not found: {DATASET_PATH}")
        return 0

    df = pd.read_excel(DATASET_PATH)
    imported = 0
    now = datetime.now(timezone.utc).isoformat()

    for _, row in df.iterrows():
        email = _clean(row.get("Email ID"))
        usn = _clean(row.get("USN"))
        name = _clean(row.get("Students Name"))
        if not email or not usn or not name:
            continue
        email = email.lower()

        filled_sems = sum(1 for c in SEM_COLUMNS if _clean(row.get(c)))
        semester = min(filled_sems + 1, 8) if filled_sems else 6
        branch = usn[5:7].upper() if len(usn) >= 7 else ""

        doc = {
            "id": str(uuid.uuid4()),
            "name": name,
            "usn": usn.upper(),
            "email": email,
            "gender": _clean(row.get("Gender")) or "",
            "phone": _clean(row.get("Mobile Number")) or "",
            "cgpa": _to_float(row.get("CGPA")),
            "branch": branch,
            "semester": semester,
            "registration_status": "pending",  # pending | active
            "source": "eligibility_list",
            "created_at": now,
        }
        res = await db.student_allowlist.update_one(
            {"email": email}, {"$setOnInsert": doc}, upsert=True
        )
        if res.upserted_id is not None:
            imported += 1

    total = await db.student_allowlist.count_documents({})
    logger.info(f"Dataset import: {imported} new, {total} total authorized students")
    return imported


async def migrate_remove_fake_data():
    """One-time cleanup of legacy fake seed data. Safe + idempotent:
    after the first successful run no fake records remain, so it becomes a no-op."""
    db = get_db()
    if await db.meta.find_one({"key": "fake_seed_cleanup_v1"}):
        return

    fake_students = await db.users.find(
        {"role": "student", "email": {"$regex": r"^student\d+@canara\.edu$"}}
    ).to_list(None)
    fake_ids = [u["id"] for u in fake_students]

    if fake_ids:
        await db.users.delete_many({"id": {"$in": fake_ids}})
        await db.applications.delete_many({"student_id": {"$in": fake_ids}})
        await db.referrals.delete_many({"student_id": {"$in": fake_ids}})
        await db.attendance.delete_many({"student_id": {"$in": fake_ids}})
        await db.drive_registrations.delete_many({"student_id": {"$in": fake_ids}})
        logger.info(f"Migration: removed {len(fake_ids)} fake student accounts")

    # Legacy fake jobs/drives were seeded alongside fake students — clear once.
    await db.jobs.delete_many({})
    await db.drives.delete_many({})
    await db.attendance.delete_many({})
    await db.drive_registrations.delete_many({})
    logger.info("Migration: cleared legacy fake jobs/drives/attendance")

    await db.meta.update_one(
        {"key": "fake_seed_cleanup_v1"},
        {"$set": {"key": "fake_seed_cleanup_v1", "done_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True,
    )
