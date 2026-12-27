"""Seed 10 alumni accounts only (idempotent). Students now come exclusively
from the official Excel eligibility dataset — no fake student generation."""
import uuid
import random
import logging
from datetime import datetime, timezone

from database import get_db
from auth import hash_password

logger = logging.getLogger(__name__)

COMPANIES = ["Google", "Microsoft", "Amazon", "Infosys", "TCS", "Wipro",
             "Flipkart", "Adobe", "Oracle", "Cisco"]
POSITIONS = ["Software Engineer", "Senior SDE", "Data Scientist",
             "ML Engineer", "Frontend Engineer", "Backend Engineer",
             "DevOps Engineer", "Product Manager", "Cloud Architect"]
ALUMNI_NAMES = [
    "Rahul Shetty", "Sneha Kulkarni", "Vikram Rao", "Ananya Menon", "Kiran Nayak",
    "Divya Sharma", "Arjun Patel", "Meghana Iyer", "Rohan Das", "Priya Nair",
]


async def seed_alumni():
    db = get_db()
    if await db.users.count_documents({"role": "alumni"}) >= 10:
        return
    random.seed(42)
    default_hash = hash_password("Password@123")
    now = datetime.now(timezone.utc).isoformat()
    docs = []
    for i in range(1, 11):
        email = f"alumni{i}@canara.edu"
        if await db.users.find_one({"email": email}):
            continue
        name = ALUMNI_NAMES[i - 1]
        docs.append({
            "id": str(uuid.uuid4()),
            "role": "alumni",
            "email": email,
            "password_hash": default_hash,
            "name": name,
            "graduation_year": random.randint(2015, 2023),
            "current_company": random.choice(COMPANIES),
            "current_position": random.choice(POSITIONS),
            "phone": f"+9199{random.randint(10000000, 99999999)}",
            "linkedin": f"https://linkedin.com/in/{name.replace(' ', '-').lower()}",
            "created_at": now,
        })
    if docs:
        await db.users.insert_many(docs)
        logger.info(f"Seeded {len(docs)} alumni accounts")


async def seed_demo_data():
    """Kept for backward-compat import; only seeds alumni now."""
    await seed_alumni()
