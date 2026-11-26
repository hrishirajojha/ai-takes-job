# Iteration 9: analyze -> score_id/rank, boost clamping, leaderboard sort/limit
import os
import pytest
import requests
from pymongo import MongoClient
from bson import ObjectId

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
CREATED = []


@pytest.fixture(scope="module")
def scored():
    r = requests.post(f"{BASE_URL}/api/analyze", data={"job_title": "Graphic Designer", "initials": "THR"}, timeout=180)
    assert r.status_code == 200, r.text
    d = r.json()
    CREATED.append(d["score_id"])
    yield d
    db = MongoClient(os.environ.get("MONGO_URL", "mongodb://localhost:27017"))[os.environ.get("DB_NAME", "test_database")]
    for sid in CREATED:
        db.scores.delete_one({"_id": ObjectId(sid), "initials": "THR"})


def cap_of(d):
    return sum(int(p.get("days_bonus") or (120, 180, 240)[i % 3]) for i, p in enumerate(d.get("power_ups", [])))


# analyze returns score id + rank
def test_analyze_score(scored):
    assert isinstance(scored["score_id"], str) and len(scored["score_id"]) == 24
    assert isinstance(scored["rank"], int) and scored["rank"] >= 1
    assert scored["initials"] == "THR"
    assert isinstance(scored["days"], int)
    assert len(scored.get("power_ups", [])) >= 1


# boost within cap
def test_boost_plus_100(scored):
    base = scored["days"]
    r = requests.post(f"{BASE_URL}/api/scores/{scored['score_id']}/boost", json={"days": base + 100})
    assert r.status_code == 200
    j = r.json()
    assert j["days"] == base + 100
    assert isinstance(j["rank"], int) and j["rank"] >= 1


# boost above cap clamps
def test_boost_clamp_high(scored):
    base = scored["days"]
    r = requests.post(f"{BASE_URL}/api/scores/{scored['score_id']}/boost", json={"days": base + 999999})
    assert r.status_code == 200
    assert r.json()["days"] == base + cap_of(scored)


# boost below base clamps to base
def test_boost_clamp_low(scored):
    base = scored["days"]
    r = requests.post(f"{BASE_URL}/api/scores/{scored['score_id']}/boost", json={"days": 1})
    assert r.status_code == 200
    assert r.json()["days"] == base


def test_boost_not_found():
    assert requests.post(f"{BASE_URL}/api/scores/000000000000000000000000/boost", json={"days": 5}).status_code == 404
    assert requests.post(f"{BASE_URL}/api/scores/badid/boost", json={"days": 5}).status_code == 404


def test_boost_invalid_body(scored):
    r = requests.post(f"{BASE_URL}/api/scores/{scored['score_id']}/boost", json={"days": "abc"})
    assert r.status_code == 422


# leaderboard sorted, max 5, no TST/ZOU
def test_leaderboard(scored):
    r = requests.get(f"{BASE_URL}/api/leaderboard")
    assert r.status_code == 200
    s = r.json()["scores"]
    assert len(s) <= 5
    days = [x["days"] for x in s]
    assert days == sorted(days, reverse=True)
    assert not any(x["initials"] in ("TST", "ZOU") for x in s)
    assert all("_id" not in x for x in s)
