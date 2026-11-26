# Iteration 15: job title preservation, not-a-job, uploads, security checks
import os
import re
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
FIX = "/app/test_fixtures"


def quick(title, initials="TST"):
    return requests.post(f"{BASE_URL}/api/analyze", data={"job_title": title, "initials": initials}, timeout=120)


# Job titles: typed text preserved, acronyms fixed
@pytest.mark.parametrize("typed,expected", [
    ("Café Owner", "Café Owner"),
    ("café owner", "café owner"),
    ("ugc creator", "UGC creator"),
    ("UGC Creator", "UGC Creator"),
    ("Video Editor", "Video Editor"),
    ("Doctor", "Doctor"),
    ("Software Engineer", "Software Engineer"),
    ("Esports Player", "Esports Player"),
])
def test_quick_title_preserved(typed, expected):
    r = quick(typed)
    assert r.status_code == 200, r.text
    d = r.json()
    assert d.get("is_real_job") is not False, d
    assert d["is_resume"] is True
    assert d["job_title"] == expected
    assert isinstance(d["days"], int) and d["days"] > 0
    assert d["initials"] == "TST"
    assert d["mode"] == "quick"


def test_60_char_title():
    t = "Senior Principal Regional Operations Logistics Manager Leads"
    assert len(t) == 60
    r = quick(t)
    assert r.status_code == 200, r.text
    d = r.json()
    if d.get("is_real_job") is not False:
        assert d["job_title"] == t
        assert len(d["job_title"]) <= 60


@pytest.mark.parametrize("typed", ["asdfgh", "🎨🎨"])
def test_not_a_job(typed):
    r = quick(typed)
    assert r.status_code == 200
    d = r.json()
    assert d.get("is_real_job") is False
    assert "score_id" not in d


# Full scan uploads
def _upload(name):
    with open(f"{FIX}/{name}", "rb") as f:
        return requests.post(f"{BASE_URL}/api/analyze", files={"file": (name, f, "application/pdf")}, data={"initials": "TST"}, timeout=180)


@pytest.mark.parametrize("name", ["resume.pdf", "linkedin_export.pdf"])
def test_upload_resume_ok(name):
    r = _upload(name)
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["is_resume"] is True and d["mode"] == "full"
    assert isinstance(d["days"], int) and d["days"] > 0
    assert d["job_title"]


def test_upload_scanned_image_pdf():
    r = _upload("scanned_image_only.pdf")
    assert r.status_code == 200
    d = r.json()
    assert d["is_resume"] is False and d["reason"] == "no_text"


def test_upload_big_rejected():
    r = _upload("big_10mb.pdf")
    assert r.status_code == 413


# Security checks
def test_debug_logos_404():
    assert requests.get(f"{BASE_URL}/api/debug/logos", timeout=20).status_code == 404


def test_boost_extra_fields_422():
    r = quick("Plumber")
    sid = r.json().get("score_id")
    assert sid
    r2 = requests.post(f"{BASE_URL}/api/scores/{sid}/boost", json={"days": 99999, "initials": "HAX", "job_title": "x"}, timeout=20)
    assert r2.status_code == 422


def test_leaderboard_fields():
    r = requests.get(f"{BASE_URL}/api/leaderboard", timeout=20)
    assert r.status_code == 200
    for s in r.json()["scores"]:
        assert re.fullmatch(r"[A-Z]{3}", s["initials"]) and s["initials"] != "YOU"
        assert "_id" not in s and "ip" not in s
        print(sorted(s.keys()))
