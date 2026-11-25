# Iteration 3: power_ups days_bonus (int 60-400) on /api/analyze quick + full scan, and bonus() clamp unit tests
import sys
import pytest
import requests
from dotenv import dotenv_values
from pymongo import MongoClient
from bson import ObjectId

FRONT_ENV = dotenv_values("/app/frontend/.env")
API = FRONT_ENV["REACT_APP_BACKEND_URL"].rstrip("/") + "/api"
BENV = dotenv_values("/app/backend/.env")

RESUME = """TEST_ Kim Lee Park
Accounts Payable Clerk, Contoso Ltd (2018-present)
- Processed 400 invoices weekly in SAP and reconciled vendor statements
- Prepared monthly accrual spreadsheets and status updates for the controller
Skills: Excel, SAP, data entry, vendor communication"""

CREATED = []


@pytest.fixture(scope="module")
def mongo():
    db = MongoClient(BENV["MONGO_URL"])[BENV["DB_NAME"]]
    yield db
    for sid in CREATED:
        db.scores.delete_one({"_id": ObjectId(sid)})


def post(data):
    r = requests.post(f"{API}/analyze", data=data, timeout=180)
    assert r.status_code == 200, r.text
    d = r.json()
    if d.get("score_id"):
        CREATED.append(d["score_id"])
    return d


@pytest.fixture(scope="module")
def quick(mongo):
    return post({"job_title": "Data Analyst", "initials": "TQA"})


@pytest.fixture(scope="module")
def full(mongo):
    return post({"text": RESUME, "initials": "TFA"})


def check_pups(d):
    assert d["is_resume"] is True
    pups = d["power_ups"]
    assert len(pups) == 3
    for p in pups:
        assert isinstance(p["days_bonus"], int), p
        assert 60 <= p["days_bonus"] <= 400, p
        assert p["skill"] and p["why"] and p["first_step"]
    print("bonuses:", [p["days_bonus"] for p in pups])


def test_quick_days_bonus(quick):
    assert quick["mode"] == "quick"
    check_pups(quick)


def test_full_days_bonus(full):
    assert full["mode"] == "full"
    check_pups(full)


def test_bonus_clamp_unit():
    sys.path.insert(0, "/app/backend")
    from server import bonus, sanitize
    assert bonus(5) == 60 and bonus(9999) == 400 and bonus("250") == 250
    assert bonus(None) == 150 and bonus("abc") == 150 and bonus(123.7) == 123
    s = sanitize({"is_resume": True, "power_ups": [{"skill": "x", "why": "y", "first_step": "z", "days_bonus": 1000}]})
    assert [p["days_bonus"] for p in s["power_ups"]] == [400, 120, 240]
