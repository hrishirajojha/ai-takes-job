# Iteration 4: "YOUR REPLACEMENTS" curated tool DB + analyze tools[] + logo/og endpoints
import os
import sys
import pytest
import requests

sys.path.insert(0, "/app/backend")
from tools_data import AI_TOOLS, candidate_tools, PROFESSION_ALIASES  # noqa: E402


def _base():
    url = os.environ.get("REACT_APP_BACKEND_URL")
    if not url:
        with open("/app/frontend/.env") as f:
            for line in f:
                if line.startswith("REACT_APP_BACKEND_URL="):
                    url = line.split("=", 1)[1].strip()
    return url.rstrip("/")


BASE_URL = _base()
TOOL_NAMES = {t["name"] for t in AI_TOOLS}
TIMEOUT = 120


def formula(t):
    return max(30, min(9999, round(60 + ((100 - t) / 100) ** 1.6 * 3600)))


def check_tools(data):
    tools = data["tools"]
    assert 1 <= len(tools) <= 3, tools
    for t in tools:
        assert t["name"] in TOOL_NAMES, t["name"]
        for k in ("brand_colour", "logo_url", "task_it_eats", "threat_score", "days", "line"):
            assert k in t
        assert t["logo_url"] == ""
        assert isinstance(t["threat_score"], int) and 0 <= t["threat_score"] <= 100
        assert t["days"] == formula(t["threat_score"])
        assert len(t["task_it_eats"].split()) <= 6
    days = [t["days"] for t in tools]
    assert days == sorted(days)
    assert data["days"] == tools[0]["days"]
    assert data["replacement_name"] == tools[0]["name"]
    assert len({t["name"] for t in tools}) == len(tools)


# Unit: tool DB + candidate matching
class TestToolsData:
    def test_db_size_and_unique(self):
        assert len(AI_TOOLS) >= 90
        assert len(TOOL_NAMES) == len(AI_TOOLS)

    def test_candidates_video_editor(self):
        c = candidate_tools("video editor")
        assert c and all("video editor" in t["professions"] for t in c)

    def test_candidates_plumber_empty(self):
        assert candidate_tools("Plumber") == []

    def test_all_professions_known(self):
        known = set(PROFESSION_ALIASES) | {"content creator"}
        for t in AI_TOOLS:
            for p in t["professions"]:
                assert p in known, (t["name"], p)


# API: analyze with tools
class TestAnalyzeTools:
    def test_video_editor(self):
        r = requests.post(f"{BASE_URL}/api/analyze", data={"job_title": "video editor"}, timeout=TIMEOUT)
        assert r.status_code == 200, r.text
        d = r.json()
        print("VIDEO", d.get("days"), d.get("replacement_name"), [(t["name"], t["threat_score"], t["days"]) for t in d.get("tools", [])])
        assert d["is_resume"] is True and d["mode"] == "quick"
        check_tools(d)
        assert d["score_id"]

    def test_plumber_no_tools(self):
        r = requests.post(f"{BASE_URL}/api/analyze", data={"job_title": "Plumber"}, timeout=TIMEOUT)
        assert r.status_code == 200, r.text
        d = r.json()
        print("PLUMBER", d.get("days"), d.get("replacement_name"), d.get("tools"))
        assert d["is_resume"] is True and d.get("is_real_job") is not False
        assert d["tools"] == []
        assert d["days"] == formula(d["automation_score"])
        assert d["replacement_name"]

    def test_gibberish(self):
        r = requests.post(f"{BASE_URL}/api/analyze", data={"job_title": "banana wizard lol"}, timeout=TIMEOUT)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d.get("is_real_job") is False
        assert "score_id" not in d

    def test_marketing_resume_text(self):
        text = ("Jane Doe. Marketing Manager at Acme Corp, 2018-present. Led integrated marketing campaigns across "
                "social media, SEO and paid advertising, growing inbound leads 140 percent. Managed a team of five "
                "marketers and a 2M budget. Built brand guidelines, ran demand gen programs, wrote campaign copy and "
                "weekly reporting decks for the CMO. Previously Marketing Coordinator at Beta Ltd managing social "
                "media calendars, email newsletters and campaign analytics. Skills: HubSpot, Google Ads, SEO, copywriting.")
        assert len(text.split()) >= 60
        r = requests.post(f"{BASE_URL}/api/analyze", data={"text": text}, timeout=TIMEOUT)
        assert r.status_code == 200, r.text
        d = r.json()
        print("MKT", d.get("initials"), d.get("job_title"), [t["name"] for t in d.get("tools", [])])
        assert d["is_resume"] is True and d["mode"] == "full"
        check_tools(d)
        mkt = {t["name"] for t in AI_TOOLS if "marketer" in t["professions"]}
        assert all(t["name"] in mkt for t in d["tools"]), d["tools"]


# API: static endpoints
class TestStatic:
    def test_logo_404(self):
        assert requests.get(f"{BASE_URL}/api/logos/nope.svg", timeout=30).status_code == 404

    def test_logo_traversal_404(self):
        assert requests.get(f"{BASE_URL}/api/logos/..%2Fserver.py", timeout=30).status_code == 404

    def test_og_default(self):
        r = requests.get(f"{BASE_URL}/api/og/default.png", timeout=30)
        assert r.status_code == 200
        assert r.headers["content-type"] == "image/png"
        assert r.content[:8] == b"\x89PNG\r\n\x1a\n"
