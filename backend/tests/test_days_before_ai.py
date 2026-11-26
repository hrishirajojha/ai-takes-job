# Regression tests for "Days Before AI Takes Your Job" backend (analyze, leaderboard, teams, og, share)
import os
import io
import pytest
import requests
from pathlib import Path
from dotenv import dotenv_values
from PIL import Image
from pymongo import MongoClient
from bson import ObjectId

FRONT_ENV = dotenv_values("/app/frontend/.env")
BASE_URL = (os.environ.get("REACT_APP_BACKEND_URL") or FRONT_ENV["REACT_APP_BACKEND_URL"]).rstrip("/")
API = f"{BASE_URL}/api"
BENV = dotenv_values("/app/backend/.env")

RESUME = """TEST_ Jane Quinn Doe
Senior Marketing Manager, Acme Corp (2019-present)
- Led cross-functional stakeholder alignment for quarterly campaign roadmaps
- Wrote weekly status updates, managed SEO content calendar and email newsletters
- Built dashboards in Google Analytics and presented quarterly decks to leadership
Marketing Coordinator, Beta Inc (2015-2019)
- Social media scheduling, copywriting, A/B testing landing pages
Skills: SEO, Copywriting, HubSpot, Stakeholder management, Negotiation
Education: BA Communications"""

RECIPE = """Grandma's banana bread. Ingredients: 3 ripe bananas, 1/3 cup melted butter, 1 tsp baking soda,
pinch of salt, 3/4 cup sugar, 1 egg beaten, 1 tsp vanilla, 1.5 cups flour. Preheat oven to 350F.
Mash bananas, mix in butter, then soda and salt, sugar, egg, vanilla, flour. Bake 60 minutes."""


def days_formula(s):
    return max(30, min(9999, round(60 + ((100 - s) / 100) ** 1.6 * 3600)))


def make_pdf(text_lines):
    """Hand-roll a minimal text PDF (no reportlab available)."""
    content = "BT /F1 11 Tf 50 750 Td 14 TL " + " ".join(
        "(" + l.replace("(", "").replace(")", "") + ") '" for l in text_lines) + " ET"
    objs = [
        "<< /Type /Catalog /Pages 2 0 R >>",
        "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
        f"<< /Length {len(content)} >>\nstream\n{content}\nendstream",
        "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    ]
    out = b"%PDF-1.4\n"
    offs = []
    for i, o in enumerate(objs, 1):
        offs.append(len(out))
        out += f"{i} 0 obj\n{o}\nendobj\n".encode()
    xref = len(out)
    out += f"xref\n0 {len(objs)+1}\n0000000000 65535 f \n".encode()
    for o in offs:
        out += f"{o:010d} 00000 n \n".encode()
    out += f"trailer\n<< /Size {len(objs)+1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF".encode()
    return out


@pytest.fixture(scope="module")
def mongo():
    c = MongoClient(BENV["MONGO_URL"])
    db = c[BENV["DB_NAME"]]
    created = {"scores": [], "teams": []}
    yield db, created
    for sid in created["scores"]:
        db.scores.delete_one({"_id": ObjectId(sid)})
    for code in created["teams"]:
        db.teams.delete_one({"code": code})
    c.close()


@pytest.fixture(scope="module")
def team(mongo):
    r = requests.post(f"{API}/teams", json={"name": "TEST_ squad"})
    assert r.status_code == 200, r.text
    t = r.json()
    mongo[1]["teams"].append(t["code"])
    return t


@pytest.fixture(scope="module")
def analyzed(mongo, team):
    r = requests.post(f"{API}/analyze", data={"text": RESUME, "team_code": team["code"].lower()}, timeout=180)
    assert r.status_code == 200, r.text
    d = r.json()
    if d.get("score_id"):
        mongo[1]["scores"].append(d["score_id"])
    return d


class TestAll:
    def test_root(self):
        assert requests.get(f"{API}/").json()["message"] == "INSERT COIN"

    # Teams
    def test_team_create(self, team):
        assert len(team["code"]) == 6 and team["code"].isupper()
        assert team["name"] == "TEST_ SQUAD"
        g = requests.get(f"{API}/teams/{team['code']}")
        assert g.status_code == 200 and g.json()["name"] == "TEST_ SQUAD"

    def test_team_default_name(self, mongo):
        r = requests.post(f"{API}/teams", json={})
        assert r.status_code == 200
        t = r.json(); mongo[1]["teams"].append(t["code"])
        assert t["name"] == f"TEAM {t['code']}"

    def test_team_404(self):
        assert requests.get(f"{API}/teams/ZZZZZ9").status_code == 404
        assert requests.post(f"{API}/teams/ZZZZZ9/join", json={"score_id": "x"}).status_code == 404
        assert requests.get(f"{API}/og/team/ZZZZZ9.png").status_code == 404
        assert requests.get(f"{API}/share/team/ZZZZZ9").status_code == 404

    def test_join_bad_score(self, team):
        assert requests.post(f"{API}/teams/{team['code']}/join", json={"score_id": "bad"}).status_code == 400
        assert requests.post(f"{API}/teams/{team['code']}/join", json={"score_id": str(ObjectId())}).status_code == 404

    # Analyze
    def test_analyze_resume_shape(self, analyzed, team):
        d = analyzed
        assert d["is_resume"] is True
        assert len(d["initials"]) == 3
        assert isinstance(d["automation_score"], int) and 0 <= d["automation_score"] <= 100
        assert d["days"] == (d["tools"][0]["days"] if d.get("tools") else days_formula(d["automation_score"]))
        assert len(d["resume_words"]) == 5
        assert len(d["boss_lines"]) == 3
        assert len(d["tasks_eaten"]) == 3
        assert 2 <= len(d["human_skills"]) <= 3
        assert len(d["power_ups"]) == 3
        for p in d["power_ups"]:
            assert p["skill"] and p["why"] and p["first_step"]
        assert d["team_code"] == team["code"]
        assert isinstance(d["score_id"], str)

    def test_score_doc_privacy(self, analyzed, mongo):
        doc = mongo[0].scores.find_one({"_id": ObjectId(analyzed["score_id"])})
        assert set(doc.keys()) == {"_id", "initials", "job_title", "days", "team_code", "created_at"}

    def test_team_has_score(self, analyzed, team):
        t = requests.get(f"{API}/teams/{team['code']}").json()
        assert any(s["id"] == analyzed["score_id"] for s in t["scores"])

    def test_join_moves_score(self, analyzed, mongo):
        r = requests.post(f"{API}/teams", json={"name": "TEST_ other"}); t2 = r.json()
        mongo[1]["teams"].append(t2["code"])
        j = requests.post(f"{API}/teams/{t2['code']}/join", json={"score_id": analyzed["score_id"]})
        assert j.status_code == 200 and j.json()["ok"] is True
        g = requests.get(f"{API}/teams/{t2['code']}").json()
        assert g["scores"][0]["id"] == analyzed["score_id"]

    def test_analyze_short(self):
        r = requests.post(f"{API}/analyze", data={"text": "too short"})
        assert r.status_code == 200 and r.json() == {"is_resume": False}

    def test_analyze_empty(self):
        r = requests.post(f"{API}/analyze", data={})
        assert r.status_code == 200 and r.json()["is_resume"] is False

    def test_analyze_recipe(self):
        r = requests.post(f"{API}/analyze", data={"text": RECIPE}, timeout=180)
        assert r.status_code == 200, r.text
        assert r.json()["is_resume"] is False

    def test_analyze_bad_pdf(self):
        r = requests.post(f"{API}/analyze", files={"file": ("x.pdf", b"not a pdf at all", "application/pdf")})
        assert r.status_code == 400

    def test_analyze_pdf(self, mongo):
        pdf = make_pdf(RESUME.replace("TEST_ ", "").split("\n"))
        r = requests.post(f"{API}/analyze", files={"file": ("cv.pdf", pdf, "application/pdf")}, timeout=180)
        assert r.status_code == 200, r.text
        d = r.json()
        if d.get("score_id"):
            mongo[1]["scores"].append(d["score_id"])
        assert d["is_resume"] is True, d
        assert d["days"] == (d["tools"][0]["days"] if d.get("tools") else days_formula(d["automation_score"]))
        assert d["team_code"] is None

    # Leaderboard
    def test_leaderboard(self, analyzed):
        r = requests.get(f"{API}/leaderboard")
        assert r.status_code == 200
        s = r.json()["scores"]
        assert len(s) <= 5
        assert [x["days"] for x in s] == sorted([x["days"] for x in s], reverse=True)
        for x in s:
            assert "_id" not in x and "initials" in x

    # OG + share
    def test_og_default(self):
        r = requests.get(f"{API}/og/default.png")
        assert r.status_code == 200 and r.headers["content-type"] == "image/png"
        assert Image.open(io.BytesIO(r.content)).size == (1200, 627)

    def test_og_team(self, team):
        r = requests.get(f"{API}/og/team/{team['code']}.png")
        assert r.status_code == 200
        assert Image.open(io.BytesIO(r.content)).size == (1200, 627)

    def test_share_default(self):
        r = requests.get(f"{API}/share")
        assert r.status_code == 200 and 'og:image' in r.text and "/api/og/default.png" in r.text
        assert 'http-equiv="refresh"' in r.text

    def test_share_team(self, team):
        r = requests.get(f"{API}/share/team/{team['code']}")
        assert r.status_code == 200
        assert f"/api/og/team/{team['code']}.png" in r.text and f"?team={team['code']}" in r.text
