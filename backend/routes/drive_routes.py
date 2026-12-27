"""Drive routes: admin CRUD with start/end time window, students/alumni view."""
from fastapi import APIRouter, Depends, HTTPException
from database import get_db
from auth import get_current_user, require_role
from models import DriveCreate, DriveUpdate, _valid_time_range
from datetime import datetime, timezone
import uuid

router = APIRouter(prefix="/drives", tags=["drives"])


def _now():
    return datetime.now(timezone.utc).isoformat()


def _strip_coords(drive: dict) -> dict:
    """Students & alumni must never see raw coordinates."""
    drive.pop("latitude", None)
    drive.pop("longitude", None)
    return drive


@router.post("")
async def create_drive(payload: DriveCreate, user: dict = Depends(require_role("admin"))):
    db = get_db()
    drive = {
        "id": str(uuid.uuid4()),
        **payload.model_dump(),
        "created_by": user["id"],
        "created_at": _now(),
    }
    await db.drives.insert_one(drive)
    drive.pop("_id", None)
    return drive


@router.get("")
async def list_drives(user: dict = Depends(get_current_user)):
    db = get_db()
    drives = await db.drives.find({}, {"_id": 0}).sort("date", 1).to_list(1000)
    if user["role"] in ("student", "alumni"):
        drives = [_strip_coords(d) for d in drives]
    return drives


@router.get("/{drive_id}")
async def get_drive(drive_id: str, user: dict = Depends(get_current_user)):
    db = get_db()
    drive = await db.drives.find_one({"id": drive_id}, {"_id": 0})
    if not drive:
        raise HTTPException(404, "Drive not found")
    if user["role"] in ("student", "alumni"):
        _strip_coords(drive)
    return drive


@router.patch("/{drive_id}")
async def update_drive(drive_id: str, payload: DriveUpdate, user: dict = Depends(require_role("admin"))):
    db = get_db()
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    existing = await db.drives.find_one({"id": drive_id})
    if not existing:
        raise HTTPException(404, "Drive not found")

    # Validate time range against merged result
    start = updates.get("start_time", existing.get("start_time"))
    end = updates.get("end_time", existing.get("end_time"))
    if start and end and not _valid_time_range(start, end):
        raise HTTPException(400, "End time must be later than start time (HH:MM, 24h).")

    if updates:
        await db.drives.update_one({"id": drive_id}, {"$set": updates})
    return await db.drives.find_one({"id": drive_id}, {"_id": 0})


@router.delete("/{drive_id}")
async def delete_drive(drive_id: str, user: dict = Depends(require_role("admin"))):
    db = get_db()
    res = await db.drives.delete_one({"id": drive_id})
    if res.deleted_count == 0:
        raise HTTPException(404, "Drive not found")
    return {"deleted": True}


@router.post("/{drive_id}/register")
async def register_drive(drive_id: str, user: dict = Depends(require_role("student"))):
    db = get_db()
    drive = await db.drives.find_one({"id": drive_id})
    if not drive:
        raise HTTPException(404, "Drive not found")
    existing = await db.drive_registrations.find_one({"student_id": user["id"], "drive_id": drive_id})
    if existing:
        raise HTTPException(400, "Already registered")
    doc = {
        "id": str(uuid.uuid4()),
        "student_id": user["id"],
        "drive_id": drive_id,
        "student_name": user.get("name", ""),
        "created_at": _now(),
    }
    await db.drive_registrations.insert_one(doc)
    return {"registered": True}


@router.get("/{drive_id}/registered")
async def am_registered(drive_id: str, user: dict = Depends(require_role("student"))):
    db = get_db()
    existing = await db.drive_registrations.find_one({"student_id": user["id"], "drive_id": drive_id})
    return {"registered": existing is not None}
