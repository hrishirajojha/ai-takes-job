# Iteration 16: unemployed special case, leaderboard fields, favicon
import os
import pytest
import requests
from pymongo import MongoClient
from dotenv import dotenv_values

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
ENV = dotenv_values("/app/backend/.env")
DB = MongoClient(ENV["MONGO_URL"])[ENV["DB_NAME"]]
FIX = "/app/test_fixtures"
UNEMP = ['unemployed', 'Jobless', 'between jobs', 'job seeker', 'looking for work', 'laid off', 'open to work',
         'no job', 'desempleado', 'arbeitslos', 'chômeur', '失业']


def quick(title, initials="ZZZ"):
    return requests.post(f"{BASE_URL}/api/analyze", data={"job_title": title, "initials": initials}, timeout=120)


# Unemployed: no score saved, 3 hire power-ups
@pytest.mark.parametrize("typed", UNEMP)
def test_unemployed_quick(typed):
    before = DB.scores.count_documents({})
    r = quick(typed)
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["unemployed"] is True
    assert d["days"] is None
    assert d["score_id"] is None
    assert d["mode"] == "quick"
    assert len(d["power_ups"]) == 3
    for p in d["power_ups"]:
        assert p["skill"] and p["why"] and p["first_step"]
    assert DB.scores.count_documents({}) == before


# Normal titles still scored
@pytest.mark.parametrize("typed", ["Doctor", "Software Engineer"])
def test_normal_titles(typed):
    r = quick(typed)
    assert r.status_code == 200, r.text
    d = r.json()
    assert not d.get("unemployed")
    assert isinstance(d["days"], int) and d["days"] > 0
    assert isinstance(d["score_id"], str)
    DB.scores.delete_one({"_id": __import__("bson").ObjectId(d["score_id"])})


# Full scan resume still normal
def test_full_scan_resume():
    with open(f"{FIX}/resume.pdf", "rb") as f:
        r = requests.post(f"{BASE_URL}/api/analyze", files={"file": ("resume.pdf", f, "application/pdf")},
                          data={"initials": "ZZZ"}, timeout=180)
    assert r.status_code == 200, r.text
    d = r.json()
    assert not d.get("unemployed")
    assert d["mode"] == "full"
    assert isinstance(d["days"], int)
    if d.get("score_id"):
        DB.scores.delete_one({"_id": __import__("bson").ObjectId(d["score_id"])})


# Leaderboard only exposes public fields
def test_leaderboard_fields():
    r = requests.get(f"{BASE_URL}/api/leaderboard", timeout=30)
    assert r.status_code == 200
    for s in r.json()["scores"]:
        assert set(s.keys()) == {"id", "initials", "job_title", "days", "mode", "created_at"}


# Favicon
@pytest.mark.parametrize("path", ["/favicon.svg", "/favicon.ico"])
def test_favicon(path):
    r = requests.get(f"{BASE_URL}{path}", timeout=30)
    assert r.status_code == 200
    assert "html" not in r.headers.get("content-type", "")


def test_index_icon_link():
    r = requests.get(f"{BASE_URL}/", timeout=30)
    assert 'rel="icon"' in r.text
