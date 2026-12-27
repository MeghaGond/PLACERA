"""Auth routes: dataset-restricted student register, alumni register, login, me."""
from fastapi import APIRouter, HTTPException, Depends
from database import get_db
from auth import hash_password, verify_password, create_access_token, get_current_user
from models import StudentRegister, AlumniRegister, LoginPayload
from datetime import datetime, timezone
import uuid

router = APIRouter(prefix="/auth", tags=["auth"])


def _now():
    return datetime.now(timezone.utc).isoformat()


@router.post("/register/student")
async def register_student(payload: StudentRegister):
    """Only students present in the admin-managed eligibility dataset may register.
    Official fields (name/USN/branch/semester/CGPA) come from the dataset."""
    db = get_db()
    email = payload.email.lower()

    allowed = await db.student_allowlist.find_one({"email": email})
    if not allowed:
        raise HTTPException(
            status_code=403,
            detail="This email is not registered in the college student database. Please contact the Placement Officer.",
        )
    if await db.users.find_one({"email": email}):
        raise HTTPException(
            status_code=400,
            detail="This email is already registered. Please login instead.",
        )

    user_id = str(uuid.uuid4())
    doc = {
        "id": user_id,
        "role": "student",
        "email": email,
        "password_hash": hash_password(payload.password),
        "name": allowed.get("name", ""),
        "usn": allowed.get("usn", ""),
        "branch": allowed.get("branch", ""),
        "semester": allowed.get("semester"),
        "phone": allowed.get("phone", ""),
        "gender": allowed.get("gender", ""),
        "cgpa": allowed.get("cgpa") or 0.0,
        "skills": [],
        "resume_url": "",
        "github": "",
        "linkedin": "",
        "registration_status": "active",
        "created_at": _now(),
    }
    await db.users.insert_one(doc)
    await db.student_allowlist.update_one(
        {"email": email}, {"$set": {"registration_status": "active"}}
    )
    token = create_access_token(user_id, "student")
    doc.pop("password_hash")
    doc.pop("_id", None)
    return {"access_token": token, "token_type": "bearer", "user": doc}


@router.post("/register/alumni")
async def register_alumni(payload: AlumniRegister):
    db = get_db()
    email = payload.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Email already registered")

    user_id = str(uuid.uuid4())
    doc = {
        "id": user_id,
        "role": "alumni",
        "email": email,
        "password_hash": hash_password(payload.password),
        "name": payload.name,
        "graduation_year": payload.graduation_year,
        "current_company": payload.current_company,
        "current_position": payload.current_position,
        "phone": payload.phone,
        "linkedin": payload.linkedin,
        "created_at": _now(),
    }
    await db.users.insert_one(doc)
    token = create_access_token(user_id, "alumni")
    doc.pop("password_hash")
    doc.pop("_id", None)
    return {"access_token": token, "token_type": "bearer", "user": doc}


@router.post("/login")
async def login(payload: LoginPayload):
    db = get_db()
    email = payload.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    # Strict role check — user must login as their exact role
    if user["role"] != payload.role:
        raise HTTPException(
            status_code=403,
            detail=f"This account is registered as {user['role']}. Please login from the {user['role']} tab.",
        )

    token = create_access_token(user["id"], user["role"])
    user.pop("password_hash", None)
    user.pop("_id", None)
    return {"access_token": token, "token_type": "bearer", "user": user}


@router.get("/me")
async def me(user: dict = Depends(get_current_user)):
    return user


@router.post("/logout")
async def logout(user: dict = Depends(get_current_user)):
    # JWT stateless - client discards token
    return {"message": "Logged out"}
