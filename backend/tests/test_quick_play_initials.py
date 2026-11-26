# Iteration 2: Quick Play (job_title) + initials on /api/analyze, leaderboard mode field
import pytest
import requests
from dotenv import dotenv_values
from pymongo import MongoClient
from bson import ObjectId

FRONT_ENV = dotenv_values("/app/frontend/.env")
API = FRONT_ENV["REACT_APP_BACKEND_URL"].rstrip("/") + "/api"
BENV = dotenv_values("/app/backend/.env")

RESUME = """TEST_ Jane Quinn Doe
Senior Data Analyst, Acme Corp (2019-present)
- Built weekly SQL dashboards in Tableau and wrote status updates for leadership
- Led cross-functional stakeholder alignment on quarterly KPI roadmaps
Skills: SQL, Python, Tableau, Stakeholder management"""

CREATED = []


def days_formula(s):
    return max(30, min(9999, round(60 + ((100 - s) / 100) ** 1.6 * 3600)))


@pytest.fixture(scope="module")
def mongo():
    db = MongoClient(BENV["MONGO_URL"])[BENV["DB_NAME"]]
    yield db
    for sid in CREATED:  # cleanup only what we created
        db.scores.delete_one({"_id": ObjectId(sid)})


def post(data):
    r = requests.post(f"{API}/analyze", data=data, timeout=180)
    assert r.status_code == 200, r.text
    return r.json()


# Quick play typo'd title + chosen initials
@pytest.fixture(scope="module")
def quick(mongo):
    d = post({"job_title": "senoir markting manger", "initials": "ABC"})
    if d.get("score_id"):
        CREATED.append(d["score_id"])
    return d


def test_quick_shape(quick):
    assert quick["is_resume"] is True
    assert quick.get("is_real_job") is not False
    assert quick["mode"] == "quick"
    assert quick["initials"] == "ABC"
    jt = quick["job_title"]
    assert "SENIOR" in jt and "MARKETING" in jt and "MANAGER" in jt, jt
    assert quick["days"] == (quick["tools"][0]["days"] if quick.get("tools") else days_formula(quick["automation_score"]))
    assert len(quick["power_ups"]) == 3 and len(quick["resume_words"]) == 5
    assert isinstance(quick["score_id"], str)


def test_quick_score_doc(quick, mongo):
    doc = mongo.scores.find_one({"_id": ObjectId(quick["score_id"])})
    assert doc["mode"] == "quick"
    assert doc["initials"] == "ABC"
    assert doc["job_title"] == quick["job_title"]
    assert set(doc.keys()) <= {"_id", "initials", "job_title", "days", "mode", "team_code", "created_at"}
    assert "senoir" not in str(doc).lower()


# Gibberish -> not a real job, nothing stored
def test_gibberish_not_stored(mongo):
    before = mongo.scores.count_documents({})
    d = post({"job_title": "asdfgh qwerty", "initials": "QQQ"})
    assert d.get("is_real_job") is False, d
    assert "score_id" not in d
    assert mongo.scores.count_documents({"initials": "QQQ"}) == 0
    assert mongo.scores.count_documents({}) <= before + 1  # tolerate concurrent runs


def test_offensive_not_stored(mongo):
    d = post({"job_title": "professional racist troll", "initials": "QQR"})
    assert d.get("is_real_job") is False, d
    assert mongo.scores.count_documents({"initials": "QQR"}) == 0


def test_short_job_title():
    d = post({"job_title": " x "})
    assert d["is_real_job"] is False and d["mode"] == "quick"


# Full scan with chosen initials
def test_full_with_initials(mongo):
    d = post({"text": RESUME, "initials": "XYZ"})
    CREATED.append(d["score_id"])
    assert d["mode"] == "full" and d["initials"] == "XYZ"
    assert "is_real_job" not in d
    assert mongo.scores.find_one({"_id": ObjectId(d["score_id"])})["mode"] == "full"


# Invalid initials fall back to AI-provided ones
def test_invalid_initials_fallback(mongo):
    d = post({"job_title": "Accountant", "initials": "1!"})
    CREATED.append(d["score_id"])
    assert d["initials"] == "YOU", d["initials"]
    assert d["mode"] == "quick"


def test_leaderboard_has_mode():
    r = requests.get(f"{API}/leaderboard", timeout=30)
    assert r.status_code == 200
    for s in r.json()["scores"]:
        assert s["mode"] in ("full", "quick")
        assert set(s.keys()) == {"id", "initials", "job_title", "days", "mode", "team_code", "created_at"}
