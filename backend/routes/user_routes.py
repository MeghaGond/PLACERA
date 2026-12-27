"""User & profile routes + admin-managed student dataset.
Resumes are stored in Emergent object storage and downloaded via an
authenticated endpoint (never public URLs)."""
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Response
from database import get_db
from auth import get_current_user, require_role
from models import StudentProfileUpdate, AlumniProfileUpdate, DatasetStudentCreate, DatasetStudentUpdate
from storage import put_object, get_object, make_path
from pathlib import Path
from datetime import datetime, timezone
import uuid

router = APIRouter(prefix="/users", tags=["users"])

MAX_RESUME_BYTES = 5 * 1024 * 1024


def _now():
    return datetime.now(timezone.utc).isoformat()


@router.get("/me")
async def get_me(user: dict = Depends(get_current_user)):
    return user


# Student-editable fields ONLY. Dataset-controlled fields (name, usn, branch,
# semester, cgpa, email) cannot be modified by students.
STUDENT_EDITABLE = {"skills", "github", "linkedin", "phone"}


@router.patch("/me/student")
async def update_student(
    payload: StudentProfileUpdate,
    user: dict = Depends(require_role("student")),
):
    db = get_db()
    updates = {k: v for k, v in payload.model_dump().items() if v is not None and k in STUDENT_EDITABLE}
    if updates:
        await db.users.update_one({"id": user["id"]}, {"$set": updates})
    updated = await db.users.find_one({"id": user["id"]}, {"password_hash": 0, "_id": 0})
    return updated


@router.patch("/me/alumni")
async def update_alumni(
    payload: AlumniProfileUpdate,
    user: dict = Depends(require_role("alumni")),
):
    db = get_db()
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if updates:
        await db.users.update_one({"id": user["id"]}, {"$set": updates})
    updated = await db.users.find_one({"id": user["id"]}, {"password_hash": 0, "_id": 0})
    return updated


@router.post("/me/resume")
async def upload_resume(
    file: UploadFile = File(...),
    user: dict = Depends(require_role("student")),
):
    ext = Path(file.filename or "").suffix.lower()
    if ext not in (".pdf", ".doc", ".docx"):
        raise HTTPException(status_code=400, detail="Only PDF/DOC/DOCX allowed")

    content = await file.read()
    if len(content) == 0:
        raise HTTPException(400, "Empty file")
    if len(content) > MAX_RESUME_BYTES:
        raise HTTPException(400, "File too large (max 5 MB)")

    storage_path = make_path("resumes", user["id"], ext)
    result = put_object(storage_path, content, file.content_type or "application/octet-stream")

    db = get_db()
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"resume_path": result["path"], "resume_name": file.filename}},
    )
    return {"resume_name": file.filename}


@router.get("/me/resume/file")
async def download_resume(user: dict = Depends(require_role("student", "admin"))):
    """Authenticated resume download: the owning student or admin only."""
    db = get_db()
    fresh = await db.users.find_one({"id": user["id"]})
    path = (fresh or {}).get("resume_path")
    if not path:
        raise HTTPException(404, "No resume uploaded")
    data, content_type = get_object(path)
    return Response(
        content=data,
        media_type=content_type,
        headers={"Content-Disposition": f'attachment; filename="{fresh.get("resume_name", "resume")}"'},
    )


# ---------- Registered students / alumni (Admin) ----------

@router.get("/students")
async def list_students(user: dict = Depends(require_role("admin"))):
    db = get_db()
    students = await db.users.find({"role": "student"}, {"password_hash": 0, "_id": 0}).to_list(2000)
    return students


@router.get("/alumni")
async def list_alumni(user: dict = Depends(require_role("admin"))):
    db = get_db()
    alumni = await db.users.find({"role": "alumni"}, {"password_hash": 0, "_id": 0}).to_list(1000)
    return alumni


# Public alumni directory for referral picking (students need this)
@router.get("/alumni/directory")
async def alumni_directory(user: dict = Depends(require_role("student"))):
    db = get_db()
    alumni = await db.users.find(
        {"role": "alumni"},
        {"password_hash": 0, "_id": 0, "phone": 0, "email": 0},
    ).to_list(1000)
    return alumni


@router.delete("/students/{student_id}")
async def delete_student(student_id: str, user: dict = Depends(require_role("admin"))):
    db = get_db()
    res = await db.users.delete_one({"id": student_id, "role": "student"})
    if res.deleted_count == 0:
        raise HTTPException(404, "Student not found")
    return {"deleted": True}


@router.delete("/alumni/{alumni_id}")
async def delete_alumni(alumni_id: str, user: dict = Depends(require_role("admin"))):
    db = get_db()
    res = await db.users.delete_one({"id": alumni_id, "role": "alumni"})
    if res.deleted_count == 0:
        raise HTTPException(404, "Alumni not found")
    return {"deleted": True}


# ---------- Admin-managed student dataset (allowlist) ----------

@router.get("/dataset/students")
async def list_dataset_students(
    search: str = "",
    user: dict = Depends(require_role("admin")),
):
    db = get_db()
    q = {}
    if search:
        q["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"email": {"$regex": search, "$options": "i"}},
            {"usn": {"$regex": search, "$options": "i"}},
        ]
    docs = await db.student_allowlist.find(q, {"_id": 0}).sort("usn", 1).to_list(2000)
    return docs


@router.post("/dataset/students")
async def add_dataset_student(payload: DatasetStudentCreate, user: dict = Depends(require_role("admin"))):
    db = get_db()
    email = payload.email.lower()
    usn = payload.usn.upper().strip()
    if await db.student_allowlist.find_one({"$or": [{"email": email}, {"usn": usn}]}):
        raise HTTPException(400, "A student with this email or USN already exists in the dataset")
    doc = {
        "id": str(uuid.uuid4()),
        "name": payload.name,
        "usn": usn,
        "email": email,
        "gender": payload.gender or "",
        "phone": payload.phone or "",
        "cgpa": payload.cgpa,
        "branch": payload.branch or "",
        "semester": payload.semester,
        "registration_status": "pending",
        "source": "manual",
        "created_at": _now(),
    }
    await db.student_allowlist.insert_one(doc)
    doc.pop("_id", None)
    return doc


@router.patch("/dataset/students/{record_id}")
async def update_dataset_student(
    record_id: str, payload: DatasetStudentUpdate, user: dict = Depends(require_role("admin"))
):
    db = get_db()
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if "email" in updates:
        updates["email"] = updates["email"].lower()
    if "usn" in updates:
        updates["usn"] = updates["usn"].upper().strip()
    if not updates:
        return await db.student_allowlist.find_one({"id": record_id}, {"_id": 0})
    res = await db.student_allowlist.update_one({"id": record_id}, {"$set": updates})
    if res.matched_count == 0:
        raise HTTPException(404, "Dataset record not found")
    return await db.student_allowlist.find_one({"id": record_id}, {"_id": 0})


@router.delete("/dataset/students/{record_id}")
async def delete_dataset_student(record_id: str, user: dict = Depends(require_role("admin"))):
    db = get_db()
    rec = await db.student_allowlist.find_one({"id": record_id})
    if not rec:
        raise HTTPException(404, "Dataset record not found")
    await db.student_allowlist.delete_one({"id": record_id})
    # Deactivate any registered account tied to this email
    await db.users.delete_one({"email": rec["email"], "role": "student"})
    return {"deleted": True}
