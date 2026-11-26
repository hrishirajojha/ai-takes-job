# Iteration 13: resilient /api/analyze pipeline (special chars, zero-tool titles, friendly initials, no YOU on leaderboard)
import re
import pytest
import requests
from dotenv import dotenv_values
from pymongo import MongoClient
from bson import ObjectId

API = dotenv_values("/app/frontend/.env")["REACT_APP_BACKEND_URL"].rstrip("/") + "/api"
BENV = dotenv_values("/app/backend/.env")
CREATED = []


@pytest.fixture(scope="module", autouse=True)
def cleanup():
    yield
    db = MongoClient(BENV["MONGO_URL"])[BENV["DB_NAME"]]
    for sid in CREATED:
        db.scores.delete_one({"_id": ObjectId(sid)})


def run(title, initials="KIT"):
    data = {"job_title": title}
    if initials is not None:
        data["initials"] = initials
    r = requests.post(f"{API}/analyze", data=data, timeout=120)
    assert r.status_code == 200, f"{title}: {r.status_code} {r.text[:300]}"
    d = r.json()
    if d.get("score_id"):
        CREATED.append(d["score_id"])
    return d


def check_ok(d, title):
    assert d["is_resume"] is True
    assert d.get("is_real_job") is not False
    assert isinstance(d["days"], int) and d["days"] >= 30
    assert isinstance(d["job_title"], str) and d["job_title"]
    assert isinstance(d["tools"], list)
    assert re.fullmatch(r"[A-Z]{3}", d["initials"]) and d["initials"] != "YOU"
    assert d["score_id"]


class TestTitlesA:
    @pytest.mark.parametrize("title", ["Café Owner", "Video Editor", "UGC Creator", "Doctor"])
    def test_title(self, title):
        d = run(title)
        check_ok(d, title)
        print(title, "->", d["job_title"], d["days"], [t["name"] for t in d["tools"]], d["initials"])
        if title == "Café Owner":
            assert "CAF" in d["job_title"]


class TestTitlesB:
    @pytest.mark.parametrize("title", ["Interior Designer", "Esports Player", "Software Engineer", "Diseñador & UX/UI 🎨"])
    def test_title(self, title):
        d = run(title, initials="YOU" if title == "Esports Player" else (None if title == "Interior Designer" else "ACE"))
        check_ok(d, title)
        print(title, "->", d["job_title"], d["days"], [t["name"] for t in d["tools"]], d["initials"])
        if title.startswith("Diseñador"):
            assert "Ñ" in d["job_title"] or "N" in d["job_title"]
            print("accent preserved:", "Ñ" in d["job_title"])


class TestMisc:
    def test_gibberish(self):
        r = requests.post(f"{API}/analyze", data={"job_title": "asdfgh", "initials": "KIT"}, timeout=120)
        assert r.status_code == 200
        d = r.json()
        assert d["is_real_job"] is False
        assert not d.get("score_id")

    def test_leaderboard_no_you(self):
        r = requests.get(f"{API}/leaderboard", timeout=20)
        assert r.status_code == 200
        scores = r.json()["scores"]
        assert all(s["initials"] != "YOU" for s in scores)
        assert all("_id" not in s for s in scores)

    def test_db_has_no_you(self):
        db = MongoClient(BENV["MONGO_URL"])[BENV["DB_NAME"]]
        assert db.scores.count_documents({"initials": "YOU"}) == 0
