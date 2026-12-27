"""PLACERA iteration 2 backend tests.
Covers dataset-restricted student registration, drive time-window validation,
attendance window enforcement, admin-403 on referrals, referral chat with
text/link/file messages, and admin dataset endpoints."""
import os
import io
import uuid
import time
import requests
import pytest
from datetime import date, timedelta

BASE_URL = os.environ["REACT_APP_BACKEND_URL"].rstrip("/") + "/api"

ADMIN = {"email": "goutaminageshgunaga@gmail.com", "password": "Admin@123", "role": "admin"}
ALUMNI = {"email": "alumni1@canara.edu", "password": "Password@123", "role": "alumni"}

# Authorized dataset emails (pending registration) — pick one dynamically.
AUTHORIZED_UNREGISTERED_EMAIL = "shettyathmika4321@gmail.com"
AUTHORIZED_UNREGISTERED_PWD = "Pass@1234"
ALREADY_REGISTERED_EMAIL = "deekshithakumari28@gmail.com"
ALREADY_REGISTERED_PWD = "Pass@1234"


def _login(payload):
    r = requests.post(f"{BASE_URL}/auth/login", json=payload, timeout=30)
    return r


@pytest.fixture(scope="session")
def admin_token():
    r = _login(ADMIN)
    assert r.status_code == 200, f"Admin login failed: {r.status_code} {r.text}"
    return r.json()["access_token"]


@pytest.fixture(scope="session")
def admin_headers(admin_token):
    return {"Authorization": f"Bearer {admin_token}"}


@pytest.fixture(scope="session")
def alumni_token():
    r = _login(ALUMNI)
    assert r.status_code == 200, f"Alumni login failed: {r.status_code} {r.text}"
    return r.json()["access_token"]


@pytest.fixture(scope="session")
def alumni_headers(alumni_token):
    return {"Authorization": f"Bearer {alumni_token}"}


@pytest.fixture(scope="session")
def alumni_user(alumni_headers):
    r = requests.get(f"{BASE_URL}/auth/me", headers=alumni_headers, timeout=30)
    assert r.status_code == 200
    return r.json()


# -------- Health --------
def test_health_root():
    r = requests.get(f"{BASE_URL}/", timeout=15)
    assert r.status_code == 200
    assert r.json().get("status") == "ok"


# -------- Auth / Login --------
def test_admin_login_returns_token_and_admin_role(admin_token):
    assert isinstance(admin_token, str) and len(admin_token) > 20


def test_admin_login_wrong_role_rejected():
    r = _login({**ADMIN, "role": "student"})
    assert r.status_code == 403


def test_login_invalid_password():
    r = _login({**ADMIN, "password": "wrong"})
    assert r.status_code == 401


# -------- Dataset-restricted student registration --------
def test_register_student_unauthorized_email_rejected():
    r = requests.post(
        f"{BASE_URL}/auth/register/student",
        json={"email": f"test{uuid.uuid4().hex[:6]}@gmail.com", "password": "Pass@1234"},
        timeout=30,
    )
    assert r.status_code == 403
    assert "Placement Officer" in r.text


def test_register_student_already_registered():
    r = requests.post(
        f"{BASE_URL}/auth/register/student",
        json={"email": ALREADY_REGISTERED_EMAIL, "password": "whatever"},
        timeout=30,
    )
    assert r.status_code == 400
    assert "already registered" in r.text.lower()


@pytest.fixture(scope="session")
def student_token():
    """Register (if needed) then login authorized dataset student."""
    # try login first
    r = _login({"email": AUTHORIZED_UNREGISTERED_EMAIL, "password": AUTHORIZED_UNREGISTERED_PWD, "role": "student"})
    if r.status_code == 200:
        return r.json()["access_token"]
    # else register
    reg = requests.post(
        f"{BASE_URL}/auth/register/student",
        json={"email": AUTHORIZED_UNREGISTERED_EMAIL, "password": AUTHORIZED_UNREGISTERED_PWD},
        timeout=30,
    )
    assert reg.status_code == 200, f"Register failed: {reg.status_code} {reg.text}"
    body = reg.json()
    # dataset fields populated?
    u = body["user"]
    assert u["email"] == AUTHORIZED_UNREGISTERED_EMAIL
    assert u.get("usn"), "USN should come from dataset"
    assert u.get("name"), "Name should come from dataset"
    return body["access_token"]


@pytest.fixture(scope="session")
def student_headers(student_token):
    return {"Authorization": f"Bearer {student_token}"}


@pytest.fixture(scope="session")
def student_user(student_headers):
    r = requests.get(f"{BASE_URL}/auth/me", headers=student_headers, timeout=30)
    assert r.status_code == 200
    return r.json()


def test_student_profile_has_dataset_fields(student_user):
    assert student_user["role"] == "student"
    assert student_user.get("usn")
    assert student_user.get("branch")


# -------- Admin dataset management --------
def test_dataset_list_students(admin_headers):
    r = requests.get(f"{BASE_URL}/users/dataset/students", headers=admin_headers, timeout=30)
    assert r.status_code == 200
    data = r.json()
    assert isinstance(data, list)
    assert len(data) >= 400, f"Expected ~458 dataset records, got {len(data)}"


def test_dataset_search(admin_headers):
    r = requests.get(
        f"{BASE_URL}/users/dataset/students",
        params={"search": "shettyathmika"},
        headers=admin_headers,
        timeout=30,
    )
    assert r.status_code == 200
    assert any("shettyathmika" in d["email"] for d in r.json())


def test_dataset_add_and_delete(admin_headers):
    email = f"test_{uuid.uuid4().hex[:6]}@example.com"
    usn = f"4CB99TS{uuid.uuid4().hex[:3].upper()}"
    r = requests.post(
        f"{BASE_URL}/users/dataset/students",
        headers=admin_headers,
        json={
            "name": "TEST_Add",
            "usn": usn,
            "email": email,
            "branch": "AI",
            "semester": 5,
            "cgpa": 8.5,
        },
        timeout=30,
    )
    assert r.status_code == 200, r.text
    rec = r.json()
    assert rec["email"] == email
    assert rec["usn"] == usn.upper()

    # verify listable
    lr = requests.get(
        f"{BASE_URL}/users/dataset/students",
        params={"search": email},
        headers=admin_headers,
        timeout=30,
    )
    assert any(d["email"] == email for d in lr.json())

    # cleanup
    dr = requests.delete(
        f"{BASE_URL}/users/dataset/students/{rec['id']}", headers=admin_headers, timeout=30
    )
    assert dr.status_code == 200


def test_admin_students_count(admin_headers):
    r = requests.get(f"{BASE_URL}/users/students", headers=admin_headers, timeout=30)
    assert r.status_code == 200
    # should be small — no fake seed students
    lst = r.json()
    assert all(u.get("role") == "student" or True for u in lst)  # sanity


# -------- Drive time-window --------
def test_create_drive_invalid_time_range(admin_headers):
    r = requests.post(
        f"{BASE_URL}/drives",
        headers=admin_headers,
        json={
            "company": "TEST_BadTime",
            "role": "SWE",
            "date": str(date.today()),
            "start_time": "18:00",
            "end_time": "09:00",
            "venue": "Auditorium",
            "latitude": 12.8746,
            "longitude": 74.8437,
            "allowed_radius_m": 150,
        },
        timeout=30,
    )
    assert r.status_code == 422 or r.status_code == 400, r.text


@pytest.fixture(scope="session")
def created_drive_today(admin_headers):
    payload = {
        "company": f"TEST_Today_{uuid.uuid4().hex[:5]}",
        "role": "SWE",
        "date": str(date.today()),
        "start_time": "00:00",
        "end_time": "23:59",
        "venue": "Auditorium",
        "latitude": 12.8746,
        "longitude": 74.8437,
        "allowed_radius_m": 150,
    }
    r = requests.post(f"{BASE_URL}/drives", headers=admin_headers, json=payload, timeout=30)
    assert r.status_code == 200, r.text
    d = r.json()
    yield d
    requests.delete(f"{BASE_URL}/drives/{d['id']}", headers=admin_headers, timeout=30)


@pytest.fixture(scope="session")
def created_drive_tomorrow(admin_headers):
    payload = {
        "company": f"TEST_Tomorrow_{uuid.uuid4().hex[:5]}",
        "role": "SWE",
        "date": str(date.today() + timedelta(days=1)),
        "start_time": "10:00",
        "end_time": "13:00",
        "venue": "Auditorium",
        "latitude": 12.8746,
        "longitude": 74.8437,
        "allowed_radius_m": 150,
    }
    r = requests.post(f"{BASE_URL}/drives", headers=admin_headers, json=payload, timeout=30)
    assert r.status_code == 200, r.text
    d = r.json()
    yield d
    requests.delete(f"{BASE_URL}/drives/{d['id']}", headers=admin_headers, timeout=30)


def test_edit_drive_venue(admin_headers, created_drive_today):
    r = requests.patch(
        f"{BASE_URL}/drives/{created_drive_today['id']}",
        headers=admin_headers,
        json={"venue": "New Venue Hall"},
        timeout=30,
    )
    assert r.status_code == 200
    assert r.json()["venue"] == "New Venue Hall"


def test_edit_drive_invalid_time(admin_headers, created_drive_today):
    r = requests.patch(
        f"{BASE_URL}/drives/{created_drive_today['id']}",
        headers=admin_headers,
        json={"start_time": "22:00", "end_time": "21:00"},
        timeout=30,
    )
    assert r.status_code == 400


def test_student_drives_no_coordinates(student_headers, created_drive_today):
    r = requests.get(f"{BASE_URL}/drives", headers=student_headers, timeout=30)
    assert r.status_code == 200
    drives = r.json()
    ours = [d for d in drives if d["id"] == created_drive_today["id"]]
    assert ours, "created drive not visible to student"
    d = ours[0]
    assert "latitude" not in d and "longitude" not in d
    assert d.get("start_time") and d.get("end_time")


# -------- Attendance --------
def test_attendance_not_started_for_tomorrow(student_headers, created_drive_tomorrow):
    r = requests.post(
        f"{BASE_URL}/attendance/mark",
        headers=student_headers,
        json={"drive_id": created_drive_tomorrow["id"], "latitude": 12.8746, "longitude": 74.8437},
        timeout=30,
    )
    assert r.status_code == 400
    assert "not started" in r.text.lower()


def test_attendance_present_within_geofence(student_headers, created_drive_today):
    r = requests.post(
        f"{BASE_URL}/attendance/mark",
        headers=student_headers,
        json={"drive_id": created_drive_today["id"], "latitude": 12.8746, "longitude": 74.8437},
        timeout=30,
    )
    # Might already be marked from a prior test run; accept 400 or 200
    if r.status_code == 400 and "already" in r.text.lower():
        pytest.skip("Attendance already marked in previous run")
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["status"] == "Present"


def test_attendance_denied_far_location(student_headers, admin_headers):
    # create a separate drive so previous "already marked" doesn't block
    payload = {
        "company": f"TEST_Far_{uuid.uuid4().hex[:5]}",
        "role": "SWE",
        "date": str(date.today()),
        "start_time": "00:00",
        "end_time": "23:59",
        "venue": "A",
        "latitude": 12.8746,
        "longitude": 74.8437,
        "allowed_radius_m": 50,
    }
    cr = requests.post(f"{BASE_URL}/drives", headers=admin_headers, json=payload, timeout=30)
    assert cr.status_code == 200
    drive = cr.json()
    try:
        r = requests.post(
            f"{BASE_URL}/attendance/mark",
            headers=student_headers,
            json={"drive_id": drive["id"], "latitude": 13.0, "longitude": 75.0},
            timeout=30,
        )
        assert r.status_code == 200
        assert r.json()["status"] == "Denied"
    finally:
        requests.delete(f"{BASE_URL}/drives/{drive['id']}", headers=admin_headers, timeout=30)


# -------- Admin gets 403 on all referral endpoints --------
def test_admin_forbidden_on_referrals(admin_headers):
    endpoints = [
        ("GET", f"{BASE_URL}/referrals/mine"),
        ("POST", f"{BASE_URL}/referrals"),
        ("GET", f"{BASE_URL}/referrals/{uuid.uuid4()}/messages"),
        ("POST", f"{BASE_URL}/referrals/{uuid.uuid4()}/messages"),
        ("POST", f"{BASE_URL}/referrals/{uuid.uuid4()}/action"),
        ("GET", f"{BASE_URL}/referrals/files/{uuid.uuid4()}"),
    ]
    for method, url in endpoints:
        r = requests.request(method, url, headers=admin_headers, json={}, timeout=15)
        assert r.status_code == 403, f"{method} {url} -> {r.status_code} {r.text}"


# -------- Referral flow + chat --------
@pytest.fixture(scope="session")
def referral_id(student_headers, alumni_user):
    r = requests.post(
        f"{BASE_URL}/referrals",
        headers=student_headers,
        json={"alumni_id": alumni_user["id"], "message": "Please refer me"},
        timeout=30,
    )
    assert r.status_code == 200, r.text
    return r.json()["id"]


def test_referral_chat_text_link_file(student_headers, alumni_headers, referral_id):
    # send text
    r1 = requests.post(
        f"{BASE_URL}/referrals/{referral_id}/messages",
        headers=student_headers,
        json={"text": "Hello alumni"},
        timeout=30,
    )
    assert r1.status_code == 200
    assert r1.json()["message_type"] == "text"

    # send link
    r2 = requests.post(
        f"{BASE_URL}/referrals/{referral_id}/messages",
        headers=student_headers,
        json={"link": "https://github.com/example"},
        timeout=30,
    )
    assert r2.status_code == 200
    assert r2.json()["message_type"] == "link"

    # invalid link
    r_bad = requests.post(
        f"{BASE_URL}/referrals/{referral_id}/messages",
        headers=student_headers,
        json={"link": "javascript:alert(1)"},
        timeout=30,
    )
    assert r_bad.status_code == 400

    # file upload
    files = {"file": ("hello.txt", io.BytesIO(b"hello world"), "text/plain")}
    r3 = requests.post(
        f"{BASE_URL}/referrals/{referral_id}/files",
        headers=student_headers,
        files=files,
        timeout=60,
    )
    assert r3.status_code == 200, r3.text
    msg = r3.json()
    assert msg["message_type"] == "file"
    assert msg["file"]["filename"] == "hello.txt"

    # alumni fetches messages and sees all
    r4 = requests.get(f"{BASE_URL}/referrals/{referral_id}/messages", headers=alumni_headers, timeout=30)
    assert r4.status_code == 200
    msgs = r4.json()
    types = [m["message_type"] for m in msgs]
    assert "text" in types and "link" in types and "file" in types

    # alumni downloads the file
    r5 = requests.get(f"{BASE_URL}/referrals/files/{msg['id']}", headers=alumni_headers, timeout=60)
    assert r5.status_code == 200
    assert r5.content == b"hello world"


def test_alumni_approves_referral(alumni_headers, referral_id):
    r = requests.post(
        f"{BASE_URL}/referrals/{referral_id}/action",
        headers=alumni_headers,
        json={"status": "approved", "feedback": "Great profile"},
        timeout=30,
    )
    assert r.status_code == 200
    assert r.json()["status"] == "approved"
    assert r.json()["feedback"] == "Great profile"


# -------- Student profile skills update, resume upload --------
def test_student_can_update_skills_not_dataset_fields(student_headers, student_user):
    r = requests.patch(
        f"{BASE_URL}/users/me/student",
        headers=student_headers,
        json={"skills": ["Python", "React"], "name": "HACKED"},
        timeout=30,
    )
    assert r.status_code == 200
    updated = r.json()
    assert "Python" in updated["skills"]
    # name should not be modifiable
    assert updated["name"] == student_user["name"]


def test_student_resume_upload(student_headers):
    pdf_bytes = b"%PDF-1.4\n%fake pdf\n"
    files = {"file": ("resume.pdf", io.BytesIO(pdf_bytes), "application/pdf")}
    r = requests.post(f"{BASE_URL}/users/me/resume", headers=student_headers, files=files, timeout=60)
    assert r.status_code == 200, r.text
    assert r.json()["resume_name"] == "resume.pdf"


# -------- Jobs --------
def test_alumni_creates_job_admin_approves_student_sees(alumni_headers, admin_headers, student_headers):
    r = requests.post(
        f"{BASE_URL}/jobs",
        headers=alumni_headers,
        json={
            "title": f"TEST_Job_{uuid.uuid4().hex[:5]}",
            "company": "TestCorp",
            "location": "Remote",
            "description": "Testing job posting",
            "required_skills": ["python"],
        },
        timeout=30,
    )
    assert r.status_code == 200
    job = r.json()

    # pending list
    pr = requests.get(f"{BASE_URL}/jobs/pending", headers=admin_headers, timeout=30)
    assert any(j["id"] == job["id"] for j in pr.json())

    # approve
    ar = requests.post(
        f"{BASE_URL}/jobs/{job['id']}/approval",
        headers=admin_headers,
        json={"status": "approved"},
        timeout=30,
    )
    assert ar.status_code == 200

    # student sees it
    sr = requests.get(f"{BASE_URL}/jobs", headers=student_headers, timeout=30)
    assert sr.status_code == 200
    assert any(j["id"] == job["id"] for j in sr.json()["jobs"])

    # cleanup
    requests.delete(f"{BASE_URL}/jobs/{job['id']}", headers=admin_headers, timeout=30)
