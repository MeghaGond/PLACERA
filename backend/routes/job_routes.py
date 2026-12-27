"""Jobs routes: alumni create, admin approve, students browse & apply."""
from fastapi import APIRouter, Depends, HTTPException, Query
from database import get_db
from auth import get_current_user, require_role
from models import JobCreate, JobUpdate, JobApproval
from datetime import datetime, timezone
import uuid

router = APIRouter(prefix="/jobs", tags=["jobs"])


def _now():
    return datetime.now(timezone.utc).isoformat()


@router.post("")
async def create_job(payload: JobCreate, user: dict = Depends(require_role("alumni"))):
    db = get_db()
    job = {
        "id": str(uuid.uuid4()),
        **payload.model_dump(),
        "status": "pending",
        "posted_by": user["id"],
        "posted_by_name": user.get("name", ""),
        "posted_by_company": user.get("current_company", ""),
        "created_at": _now(),
    }
    await db.jobs.insert_one(job)
    job.pop("_id", None)
    return job


@router.get("")
async def list_jobs(
    search: str = "",
    skill: str = "",
    location: str = "",
    status: str = "",
    page: int = 1,
    limit: int = 20,
    user: dict = Depends(get_current_user),
):
    db = get_db()
    q = {}
    # Students see only approved jobs
    if user["role"] == "student":
        q["status"] = "approved"
    elif user["role"] == "alumni":
        # Alumni see their own jobs (any status)
        q["posted_by"] = user["id"]
    elif user["role"] == "admin" and status:
        q["status"] = status

    if search:
        q["$or"] = [
            {"title": {"$regex": search, "$options": "i"}},
            {"company": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}},
        ]
    if location:
        q["location"] = {"$regex": location, "$options": "i"}
    if skill:
        q["required_skills"] = {"$regex": skill, "$options": "i"}

    total = await db.jobs.count_documents(q)
    skip = max(0, (page - 1) * limit)
    jobs = await db.jobs.find(q, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    return {"jobs": jobs, "total": total, "page": page, "limit": limit}


@router.get("/pending")
async def pending_jobs(user: dict = Depends(require_role("admin"))):
    db = get_db()
    jobs = await db.jobs.find({"status": "pending"}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return jobs


@router.get("/{job_id}")
async def get_job(job_id: str, user: dict = Depends(get_current_user)):
    db = get_db()
    job = await db.jobs.find_one({"id": job_id}, {"_id": 0})
    if not job:
        raise HTTPException(404, "Job not found")
    if user["role"] == "student" and job["status"] != "approved":
        raise HTTPException(403, "Not accessible")
    return job


@router.patch("/{job_id}")
async def update_job(job_id: str, payload: JobUpdate, user: dict = Depends(require_role("alumni"))):
    db = get_db()
    job = await db.jobs.find_one({"id": job_id})
    if not job:
        raise HTTPException(404, "Job not found")
    if job["posted_by"] != user["id"]:
        raise HTTPException(403, "You can only edit your own jobs")
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if updates:
        updates["status"] = "pending"  # re-approval needed
        await db.jobs.update_one({"id": job_id}, {"$set": updates})
    return await db.jobs.find_one({"id": job_id}, {"_id": 0})


@router.delete("/{job_id}")
async def delete_job(job_id: str, user: dict = Depends(get_current_user)):
    db = get_db()
    job = await db.jobs.find_one({"id": job_id})
    if not job:
        raise HTTPException(404, "Job not found")
    if user["role"] == "alumni" and job["posted_by"] != user["id"]:
        raise HTTPException(403, "Forbidden")
    if user["role"] == "student":
        raise HTTPException(403, "Forbidden")
    await db.jobs.delete_one({"id": job_id})
    return {"deleted": True}


@router.post("/{job_id}/approval")
async def approve_reject_job(
    job_id: str, payload: JobApproval, user: dict = Depends(require_role("admin"))
):
    if payload.status not in ("approved", "rejected"):
        raise HTTPException(400, "Invalid status")
    db = get_db()
    res = await db.jobs.update_one({"id": job_id}, {"$set": {"status": payload.status}})
    if res.matched_count == 0:
        raise HTTPException(404, "Job not found")
    return {"status": payload.status}


# ---------- Applications ----------
@router.post("/{job_id}/apply")
async def apply_job(job_id: str, user: dict = Depends(require_role("student"))):
    db = get_db()
    job = await db.jobs.find_one({"id": job_id, "status": "approved"})
    if not job:
        raise HTTPException(404, "Job not available")
    existing = await db.applications.find_one({"student_id": user["id"], "job_id": job_id})
    if existing:
        raise HTTPException(400, "Already applied")
    app_doc = {
        "id": str(uuid.uuid4()),
        "student_id": user["id"],
        "student_name": user.get("name", ""),
        "student_usn": user.get("usn", ""),
        "job_id": job_id,
        "job_title": job.get("title"),
        "company": job.get("company"),
        "status": "applied",
        "created_at": _now(),
    }
    await db.applications.insert_one(app_doc)
    app_doc.pop("_id", None)
    return app_doc


@router.get("/applications/mine")
async def my_applications(user: dict = Depends(require_role("student"))):
    db = get_db()
    apps = await db.applications.find({"student_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return apps


# ---------- Skill gap analysis ----------
@router.get("/{job_id}/skill-gap")
async def skill_gap(job_id: str, user: dict = Depends(require_role("student"))):
    db = get_db()
    job = await db.jobs.find_one({"id": job_id})
    if not job:
        raise HTTPException(404, "Job not found")
    required = [s.strip().lower() for s in (job.get("required_skills") or []) if s.strip()]
    have = [s.strip().lower() for s in (user.get("skills") or []) if s.strip()]
    matching = sorted(set(required) & set(have))
    missing = sorted(set(required) - set(have))
    match_pct = round(len(matching) / len(required) * 100, 1) if required else 0
    recommended = missing[:5]
    return {
        "match_percentage": match_pct,
        "matching_skills": matching,
        "missing_skills": missing,
        "recommended_skills": recommended,
        "required_skills": required,
        "your_skills": have,
    }
