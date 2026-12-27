"""Pydantic models for PLACERA."""
from pydantic import BaseModel, EmailStr, Field, model_validator
from typing import List, Optional
from datetime import datetime, timezone
import uuid


def _uid() -> str:
    return str(uuid.uuid4())


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _valid_time_range(start: str, end: str) -> bool:
    """Both must be HH:MM (24h) and end strictly after start."""
    try:
        sh, sm = [int(x) for x in start.split(":")]
        eh, em = [int(x) for x in end.split(":")]
    except Exception:
        return False
    if not (0 <= sh <= 23 and 0 <= sm <= 59 and 0 <= eh <= 23 and 0 <= em <= 59):
        return False
    return (eh, em) > (sh, sm)


# ---------- Auth ----------
class StudentRegister(BaseModel):
    """Dataset-restricted registration: only email + password from the user.
    All official details come from the admin-managed student allowlist."""
    email: EmailStr
    password: str


class AlumniRegister(BaseModel):
    name: str
    graduation_year: int
    current_company: str
    current_position: str
    email: EmailStr
    phone: str
    linkedin: str
    password: str


class LoginPayload(BaseModel):
    email: EmailStr
    password: str
    role: str  # student | alumni | admin


# ---------- Profile (student-editable fields only; dataset fields are read-only) ----------
class StudentProfileUpdate(BaseModel):
    skills: Optional[List[str]] = None
    github: Optional[str] = None
    linkedin: Optional[str] = None
    phone: Optional[str] = None


class AlumniProfileUpdate(BaseModel):
    name: Optional[str] = None
    current_company: Optional[str] = None
    current_position: Optional[str] = None
    phone: Optional[str] = None
    linkedin: Optional[str] = None


# ---------- Admin-managed student dataset ----------
class DatasetStudentCreate(BaseModel):
    name: str
    usn: str
    email: EmailStr
    phone: Optional[str] = ""
    gender: Optional[str] = ""
    branch: Optional[str] = ""
    semester: Optional[int] = None
    cgpa: Optional[float] = None


class DatasetStudentUpdate(BaseModel):
    name: Optional[str] = None
    usn: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    gender: Optional[str] = None
    branch: Optional[str] = None
    semester: Optional[int] = None
    cgpa: Optional[float] = None


# ---------- Jobs ----------
class JobCreate(BaseModel):
    title: str
    company: str
    location: str
    description: str
    required_skills: List[str] = []
    salary: str = ""
    experience: str = ""
    deadline: Optional[str] = None
    apply_link: str = ""


class JobUpdate(BaseModel):
    title: Optional[str] = None
    company: Optional[str] = None
    location: Optional[str] = None
    description: Optional[str] = None
    required_skills: Optional[List[str]] = None
    salary: Optional[str] = None
    experience: Optional[str] = None
    deadline: Optional[str] = None
    apply_link: Optional[str] = None


class JobApproval(BaseModel):
    status: str  # approved | rejected


# ---------- Referrals ----------
class ReferralRequest(BaseModel):
    alumni_id: str
    job_id: Optional[str] = None
    message: str


class ReferralAction(BaseModel):
    status: str  # approved | rejected
    feedback: Optional[str] = ""


class ReferralMessageCreate(BaseModel):
    text: Optional[str] = None
    link: Optional[str] = None


# ---------- Drives ----------
class DriveCreate(BaseModel):
    company: str
    role: str
    date: str
    start_time: str
    end_time: str
    venue: str
    latitude: float
    longitude: float
    allowed_radius_m: int = 100
    description: str = ""

    @model_validator(mode="after")
    def check_times(self):
        if not _valid_time_range(self.start_time, self.end_time):
            raise ValueError("End time must be later than start time (HH:MM, 24h).")
        return self


class DriveUpdate(BaseModel):
    company: Optional[str] = None
    role: Optional[str] = None
    date: Optional[str] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    venue: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    allowed_radius_m: Optional[int] = None
    description: Optional[str] = None


# ---------- Attendance ----------
class AttendanceMark(BaseModel):
    drive_id: str
    latitude: float
    longitude: float
