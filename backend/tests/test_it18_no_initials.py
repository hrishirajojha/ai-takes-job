# Iteration 18: initials removed from leaderboard / teams / analyze; Score model has no initials
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
ALLOWED = {"id", "job_title", "days", "mode", "created_at"}


@pytest.fixture
def s():
    return requests.Session()


# Leaderboard rows: only id, job_title, days, mode, created_at
def test_leaderboard_no_initials(s):
    r = s.get(f"{BASE_URL}/api/leaderboard")
    assert r.status_code == 200
    rows = r.json()["scores"]
    assert isinstance(rows, list) and len(rows) <= 5
    for row in rows:
        assert set(row.keys()) == ALLOWED, row
        assert isinstance(row["days"], int)


# Team create -> GET rows have no initials
def test_team_rows_no_initials(s):
    r = s.post(f"{BASE_URL}/api/teams", json={"name": "TEST_it18"})
    assert r.status_code == 200
    code = r.json()["code"]
    g = s.get(f"{BASE_URL}/api/teams/{code}")
    assert g.status_code == 200
    d = g.json()
    assert d["code"] == code and d["scores"] == []
    assert "initials" not in str(d)


# Unknown team 404
def test_team_404(s):
    assert s.get(f"{BASE_URL}/api/teams/ZZZZZZ9").status_code == 404


# Analyze accepts no initials and extra 'initials' form field is ignored (no 'initials' in response)
def test_analyze_no_initials_in_response(s):
    r = s.post(f"{BASE_URL}/api/analyze", data={"job_title": "unemployed", "initials": "BOB"})
    assert r.status_code == 200, r.text
    d = r.json()
    assert "initials" not in d
    assert d.get("unemployed") is True
