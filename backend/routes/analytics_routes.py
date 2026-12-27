"""Analytics & reports. Referral data is intentionally excluded from Admin."""
from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from database import get_db
from auth import require_role
from collections import Counter
import io
import csv

router = APIRouter(tags=["analytics"])


@router.get("/analytics/admin")
async def admin_analytics(user: dict = Depends(require_role("admin"))):
    db = get_db()
    total_students = await db.student_allowlist.count_documents({})
    registered_students = await db.users.count_documents({"role": "student"})
    total_alumni = await db.users.count_documents({"role": "alumni"})
    total_jobs = await db.jobs.count_documents({})
    approved_jobs = await db.jobs.count_documents({"status": "approved"})
    pending_jobs = await db.jobs.count_documents({"status": "pending"})
    total_drives = await db.drives.count_documents({})
    attendance_present = await db.attendance.count_documents({"status": "Present"})
    total_applications = await db.applications.count_documents({})

    # Most demanded skills (from approved jobs)
    jobs = await db.jobs.find({"status": "approved"}, {"required_skills": 1, "_id": 0}).to_list(1000)
    counter = Counter()
    for j in jobs:
        for s in j.get("required_skills") or []:
            counter[s.strip().lower()] += 1
    top_skills = [{"skill": k, "count": v} for k, v in counter.most_common(10)]

    # Branch distribution from the official dataset
    students = await db.student_allowlist.find({}, {"branch": 1, "_id": 0}).to_list(2000)
    branch_counter = Counter(s.get("branch") or "Unknown" for s in students)
    branch_dist = [{"branch": k, "count": v} for k, v in branch_counter.most_common()]

    return {
        "total_students": total_students,
        "registered_students": registered_students,
        "total_alumni": total_alumni,
        "total_jobs": total_jobs,
        "approved_jobs": approved_jobs,
        "pending_jobs": pending_jobs,
        "total_drives": total_drives,
        "attendance_present": attendance_present,
        "total_applications": total_applications,
        "top_skills": top_skills,
        "branch_distribution": branch_dist,
    }


@router.get("/analytics/student")
async def student_analytics(user: dict = Depends(require_role("student"))):
    db = get_db()
    jobs_applied = await db.applications.count_documents({"student_id": user["id"]})
    refs = await db.referrals.find({"student_id": user["id"]}, {"status": 1, "_id": 0}).to_list(500)
    ref_counter = Counter(r.get("status", "pending") for r in refs)
    upcoming_drives = await db.drives.count_documents({})
    attendance_count = await db.attendance.count_documents({"student_id": user["id"], "status": "Present"})

    # Placement readiness: profile completeness + skills + resume + activity
    score = 0
    if user.get("resume_url"):
        score += 25
    if user.get("skills") and len(user["skills"]) >= 3:
        score += 25
    if user.get("cgpa") and user["cgpa"] > 0:
        score += 15
    if user.get("github"):
        score += 10
    if user.get("linkedin"):
        score += 10
    if jobs_applied > 0:
        score += 15
    score = min(score, 100)

    return {
        "jobs_applied": jobs_applied,
        "referrals_pending": ref_counter.get("pending", 0),
        "referrals_approved": ref_counter.get("approved", 0),
        "referrals_rejected": ref_counter.get("rejected", 0),
        "upcoming_drives": upcoming_drives,
        "attendance_count": attendance_count,
        "placement_readiness": score,
    }


@router.get("/analytics/alumni")
async def alumni_analytics(user: dict = Depends(require_role("alumni"))):
    db = get_db()
    my_jobs = await db.jobs.count_documents({"posted_by": user["id"]})
    approved = await db.jobs.count_documents({"posted_by": user["id"], "status": "approved"})
    pending_refs = await db.referrals.count_documents({"alumni_id": user["id"], "status": "pending"})
    total_refs = await db.referrals.count_documents({"alumni_id": user["id"]})
    return {
        "my_jobs": my_jobs,
        "approved_jobs": approved,
        "pending_referrals": pending_refs,
        "total_referrals": total_refs,
    }


# ---------- Reports (CSV) — referral report removed by policy ----------
def _csv_response(rows: list, fieldnames: list, filename: str) -> StreamingResponse:
    buf = io.StringIO()
    writer = csv.DictWriter(buf, fieldnames=fieldnames, extrasaction="ignore")
    writer.writeheader()
    for r in rows:
        writer.writerow(r)
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/reports/students")
async def report_students(user: dict = Depends(require_role("admin"))):
    db = get_db()
    students = await db.student_allowlist.find({}, {"_id": 0}).to_list(5000)
    return _csv_response(
        students,
        ["name", "usn", "branch", "semester", "cgpa", "email", "phone", "gender", "registration_status"],
        "students_report.csv",
    )


@router.get("/reports/jobs")
async def report_jobs(user: dict = Depends(require_role("admin"))):
    db = get_db()
    jobs = await db.jobs.find({}, {"_id": 0}).to_list(2000)
    for j in jobs:
        j["required_skills"] = ", ".join(j.get("required_skills") or [])
    return _csv_response(
        jobs,
        ["id", "title", "company", "location", "salary", "experience", "status", "posted_by_name", "required_skills", "created_at"],
        "jobs_report.csv",
    )


@router.get("/reports/attendance")
async def report_attendance(user: dict = Depends(require_role("admin"))):
    db = get_db()
    recs = await db.attendance.find({}, {"_id": 0}).to_list(5000)
    return _csv_response(
        recs,
        ["id", "student_name", "student_usn", "drive_company", "distance_m", "status", "timestamp"],
        "attendance_report.csv",
    )
