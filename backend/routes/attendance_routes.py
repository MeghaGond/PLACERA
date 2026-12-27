"""Geo-fenced + time-windowed attendance. Server time is authoritative."""
from fastapi import APIRouter, Depends, HTTPException
from database import get_db
from auth import require_role
from models import AttendanceMark
from datetime import datetime, timezone, date, time as dtime
from zoneinfo import ZoneInfo
import uuid
import math

router = APIRouter(prefix="/attendance", tags=["attendance"])

# College operates on Indian Standard Time
IST = ZoneInfo("Asia/Kolkata")


def _now():
    return datetime.now(timezone.utc).isoformat()


def haversine_m(lat1, lon1, lat2, lon2) -> float:
    """Distance in meters between two lat/lng points."""
    R = 6371000
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlmb = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlmb / 2) ** 2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c


def _parse_hhmm(s: str) -> dtime:
    h, m = [int(x) for x in s.split(":")]
    return dtime(h, m)


def _fmt_hhmm(s: str) -> str:
    try:
        t = _parse_hhmm(s)
        return t.strftime("%I:%M %p")
    except Exception:
        return s


def check_attendance_window(drive: dict):
    """Raise 400 unless server time is inside the drive's date+start/end window (IST)."""
    start_s = drive.get("start_time")
    end_s = drive.get("end_time")
    date_s = drive.get("date")
    if not (start_s and end_s and date_s):
        raise HTTPException(400, "Attendance window is not configured for this drive.")

    drive_date = date.fromisoformat(date_s)
    start_dt = datetime.combine(drive_date, _parse_hhmm(start_s), IST)
    end_dt = datetime.combine(drive_date, _parse_hhmm(end_s), IST)
    now = datetime.now(IST)

    if now < start_dt:
        raise HTTPException(
            400,
            f"Attendance has not started yet. It will be available from {_fmt_hhmm(start_s)} on {date_s}.",
        )
    if now > end_dt:
        raise HTTPException(
            400,
            f"Attendance is closed. The attendance window ended at {_fmt_hhmm(end_s)} on {date_s}.",
        )


@router.post("/mark")
async def mark_attendance(payload: AttendanceMark, user: dict = Depends(require_role("student"))):
    db = get_db()
    drive = await db.drives.find_one({"id": payload.drive_id})
    if not drive:
        raise HTTPException(404, "Drive not found")

    # 1. Time-window enforcement (server time, never client-supplied)
    check_attendance_window(drive)

    # 2. One attendance per drive
    existing = await db.attendance.find_one({"student_id": user["id"], "drive_id": payload.drive_id})
    if existing:
        raise HTTPException(400, "Attendance already marked for this drive")

    # 3. Server-side geofence validation (always reads latest drive config)
    distance = haversine_m(payload.latitude, payload.longitude, drive["latitude"], drive["longitude"])
    radius = drive.get("allowed_radius_m", 100)
    status = "Present" if distance <= radius else "Denied"

    record = {
        "id": str(uuid.uuid4()),
        "student_id": user["id"],
        "student_name": user.get("name", ""),
        "student_usn": user.get("usn", ""),
        "drive_id": payload.drive_id,
        "drive_company": drive.get("company"),
        "student_lat": payload.latitude,
        "student_lng": payload.longitude,
        "distance_m": round(distance, 2),
        "status": status,
        "timestamp": _now(),
    }
    await db.attendance.insert_one(record)
    record.pop("_id", None)
    return record


@router.get("/mine")
async def my_attendance(user: dict = Depends(require_role("student"))):
    db = get_db()
    recs = await db.attendance.find({"student_id": user["id"]}, {"_id": 0}).sort("timestamp", -1).to_list(1000)
    return recs


@router.get("")
async def all_attendance(user: dict = Depends(require_role("admin"))):
    db = get_db()
    recs = await db.attendance.find({}, {"_id": 0}).sort("timestamp", -1).to_list(2000)
    return recs


@router.get("/drive/{drive_id}")
async def drive_attendance(drive_id: str, user: dict = Depends(require_role("admin"))):
    db = get_db()
    recs = await db.attendance.find({"drive_id": drive_id}, {"_id": 0}).sort("timestamp", -1).to_list(2000)
    return recs
