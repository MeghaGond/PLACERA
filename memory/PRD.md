# PLACERA — Smart Placement Management System (PRD)

## Original Problem Statement
Production-style placement portal for Canara Engineering College with 3 roles
(Student, Alumni, Placement Officer/Admin): JWT auth, RBAC, jobs with admin
approval, referrals, placement drives, geo-fenced GPS attendance, skill-gap
analysis, analytics, CSV reports. Stack: React + FastAPI + MongoDB.

## Iteration 2 Requirements (current)
1. Replace fake seed data with the official Excel eligibility list (458 students) — `student_allowlist`.
2. Student registration restricted to dataset emails (backend-enforced allowlist).
3. Student master data managed only by Admin (dataset CRUD).
4. Drives use start_time + end_time (validated range).
5. Attendance allowed only inside the drive time window (server-side, IST).
6. Admin can edit drives anytime; changes apply immediately to attendance validation.
7. Referral data fully removed from Admin (APIs 403, no analytics/reports).
8. Student ↔ Alumni chat: text, links (validated), file/resume sharing (Emergent object storage, authenticated downloads, membership-checked).
9. Old fake seeder removed; one-time migration clears fake records; import is idempotent.
10. Admin account = owner email `goutaminageshgunaga@gmail.com`.

## Architecture
- Backend: FastAPI, modular routers (auth, users, jobs, referrals, drives, attendance, analytics), Motor async MongoDB, JWT Bearer, bcrypt.
- Collections: users, student_allowlist, jobs, applications, referrals, referral_messages, drives, drive_registrations, attendance, meta.
- Storage: Emergent object storage (`storage.py`) for resumes + referral files.
- Frontend: React 19 + Tailwind + shadcn/ui + Recharts + lucide-react.

## User Personas
- Student (from eligibility list, e.g. 4CB23 batch, AIML)
- Alumni (10 seeded, alumni1..10@canara.edu)
- Placement Officer/Admin (goutaminageshgunaga@gmail.com)

## Implemented (2026-09-15)
- Excel dataset import (idempotent, $setOnInsert on email) — 458 authorized students.
- Dataset-restricted registration with clear rejection message; duplicate prevention; registration_status pending/active.
- Admin dataset management: list/search/add/delete (delete deactivates registered account too).
- Drive start/end time + range validation (Pydantic + PATCH merge check) + admin edit UI.
- Server-side IST time-window enforcement in /api/attendance/mark + Haversine geofence.
- Referral chat: text/link/file messages; file upload to object storage (5MB, ext whitelist); authenticated membership-checked downloads.
- Admin fully excluded from referrals (endpoints removed/403, analytics + reports cleaned).
- One-time migration removed fake students/jobs/drives; alumni seed retained (10).
- Frontend: new Register (email+password only), dataset ManageStudents, drive create/edit with time range, referral chat dialog, updated dashboards/reports/analytics.

## Tests Performed (all passing)
- Registration: unauthorized → 403, authorized → success, duplicate → 400.
- Drives: invalid range → 400, create/edit OK, student view hides coordinates.
- Attendance: before window rejected with message, in-window + in-radius → Present, duplicate → 400.
- Referrals: student↔alumni chat text/link/file OK, invalid link/ext rejected, alumni download OK, admin → 403, unrelated student → 403, unauthenticated → 401.
- Admin analytics contain no referral fields; /api/reports/referrals → 404.
- Restart idempotency: 0 new imports on re-run; no fake data recreated.

## Backlog
- P1: Email notifications for drive announcements.
- P2: Interview scheduling module; multi-branch scaling.
- P2: Attendance report per drive drill-down in UI.
