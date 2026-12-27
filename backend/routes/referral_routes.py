"""Referral routes: strictly Student <-> Alumni. Admin gets 403 everywhere here.
Includes chat messages with text / link / file. Files live in Emergent object
storage; downloads are authenticated + membership-checked."""
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Response
from database import get_db
from auth import require_role
from models import ReferralRequest, ReferralAction, ReferralMessageCreate
from storage import put_object, get_object, make_path
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse
import uuid

router = APIRouter(prefix="/referrals", tags=["referrals"])

ALLOWED_EXTS = {".pdf", ".doc", ".docx", ".txt", ".png", ".jpg", ".jpeg"}
MAX_FILE_BYTES = 5 * 1024 * 1024  # 5 MB


def _now():
    return datetime.now(timezone.utc).isoformat()


async def _get_referral_for_member(referral_id: str, user: dict) -> dict:
    """Return referral only if the user is the student or alumni on it. Admin/others -> 403."""
    db = get_db()
    ref = await db.referrals.find_one({"id": referral_id})
    if not ref:
        raise HTTPException(404, "Referral not found")
    if user["role"] not in ("student", "alumni") or user["id"] not in (ref["student_id"], ref["alumni_id"]):
        raise HTTPException(403, "Forbidden")
    return ref


@router.post("")
async def create_referral(payload: ReferralRequest, user: dict = Depends(require_role("student"))):
    db = get_db()
    alumni = await db.users.find_one({"id": payload.alumni_id, "role": "alumni"})
    if not alumni:
        raise HTTPException(404, "Alumni not found")
    ref = {
        "id": str(uuid.uuid4()),
        "student_id": user["id"],
        "student_name": user.get("name", ""),
        "student_usn": user.get("usn", ""),
        "student_email": user.get("email", ""),
        "alumni_id": payload.alumni_id,
        "alumni_name": alumni.get("name", ""),
        "alumni_company": alumni.get("current_company", ""),
        "job_id": payload.job_id,
        "message": payload.message,
        "status": "pending",
        "feedback": "",
        "created_at": _now(),
    }
    await db.referrals.insert_one(ref)
    ref.pop("_id", None)
    return ref


@router.get("/mine")
async def my_referrals(user: dict = Depends(require_role("student", "alumni"))):
    db = get_db()
    q = {"student_id": user["id"]} if user["role"] == "student" else {"alumni_id": user["id"]}
    refs = await db.referrals.find(q, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return refs


@router.post("/{referral_id}/action")
async def act_referral(
    referral_id: str,
    payload: ReferralAction,
    user: dict = Depends(require_role("alumni")),
):
    if payload.status not in ("approved", "rejected"):
        raise HTTPException(400, "Invalid status")
    db = get_db()
    ref = await db.referrals.find_one({"id": referral_id})
    if not ref:
        raise HTTPException(404, "Referral not found")
    if ref["alumni_id"] != user["id"]:
        raise HTTPException(403, "Forbidden")
    await db.referrals.update_one(
        {"id": referral_id},
        {"$set": {"status": payload.status, "feedback": payload.feedback or "", "actioned_at": _now()}},
    )
    return await db.referrals.find_one({"id": referral_id}, {"_id": 0})


# ---------- Referral chat (text / link / file) ----------

@router.get("/{referral_id}/messages")
async def get_messages(referral_id: str, user: dict = Depends(require_role("student", "alumni"))):
    await _get_referral_for_member(referral_id, user)
    db = get_db()
    msgs = await db.referral_messages.find({"referral_id": referral_id}, {"_id": 0}).sort("created_at", 1).to_list(1000)
    return msgs


@router.post("/{referral_id}/messages")
async def send_message(
    referral_id: str,
    payload: ReferralMessageCreate,
    user: dict = Depends(require_role("student", "alumni")),
):
    await _get_referral_for_member(referral_id, user)

    text = (payload.text or "").strip()
    link = (payload.link or "").strip()
    if not text and not link:
        raise HTTPException(400, "Message cannot be empty")

    message_type = "text"
    clean_link = None
    if link:
        parsed = urlparse(link)
        if parsed.scheme not in ("http", "https") or not parsed.netloc:
            raise HTTPException(400, "Invalid link. Only http/https URLs are allowed.")
        message_type = "link"
        clean_link = link

    msg = {
        "id": str(uuid.uuid4()),
        "referral_id": referral_id,
        "sender_id": user["id"],
        "sender_role": user["role"],
        "sender_name": user.get("name", ""),
        "message_type": message_type,
        "text": text,
        "link": clean_link,
        "file": None,
        "created_at": _now(),
    }
    db = get_db()
    await db.referral_messages.insert_one(msg)
    msg.pop("_id", None)
    return msg


@router.post("/{referral_id}/files")
async def upload_referral_file(
    referral_id: str,
    file: UploadFile = File(...),
    user: dict = Depends(require_role("student", "alumni")),
):
    await _get_referral_for_member(referral_id, user)

    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_EXTS:
        raise HTTPException(400, f"File type not allowed. Allowed: {', '.join(sorted(ALLOWED_EXTS))}")

    content = await file.read()
    if len(content) == 0:
        raise HTTPException(400, "Empty file")
    if len(content) > MAX_FILE_BYTES:
        raise HTTPException(400, "File too large (max 5 MB)")

    storage_path = make_path("referrals", referral_id, ext)
    result = put_object(storage_path, content, file.content_type or "application/octet-stream")

    msg = {
        "id": str(uuid.uuid4()),
        "referral_id": referral_id,
        "sender_id": user["id"],
        "sender_role": user["role"],
        "sender_name": user.get("name", ""),
        "message_type": "file",
        "text": "",
        "link": None,
        "file": {
            "filename": file.filename,
            "storage_path": result["path"],
            "file_type": file.content_type or "application/octet-stream",
            "size": result.get("size", len(content)),
            "uploaded_by": user["id"],
        },
        "created_at": _now(),
    }
    db = get_db()
    await db.referral_messages.insert_one(msg)
    msg.pop("_id", None)
    return msg


@router.get("/files/{message_id}")
async def download_referral_file(message_id: str, user: dict = Depends(require_role("student", "alumni"))):
    """Authenticated, membership-checked file download. Admin is denied by require_role.
    Unrelated students/alumni are denied by the membership check."""
    db = get_db()
    msg = await db.referral_messages.find_one({"id": message_id, "message_type": "file"})
    if not msg or not msg.get("file"):
        raise HTTPException(404, "File not found")
    await _get_referral_for_member(msg["referral_id"], user)

    data, content_type = get_object(msg["file"]["storage_path"])
    return Response(
        content=data,
        media_type=msg["file"].get("file_type") or content_type,
        headers={"Content-Disposition": f'attachment; filename="{msg["file"]["filename"]}"'},
    )
