# Tool 'kind' field (3D critter type) on /api/analyze tools + static data checks
import json
import os
import sys

import pytest
import requests

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from tools_data import AI_TOOLS, TOOL_KINDS  # noqa: E402


def _base():
    url = os.environ.get("REACT_APP_BACKEND_URL")
    if not url:
        with open("/app/frontend/.env") as f:
            for line in f:
                if line.startswith("REACT_APP_BACKEND_URL="):
                    url = line.split("=", 1)[1].strip()
    return url.rstrip("/")


BASE_URL = _base()
TIMEOUT = 120
KINDS = {"clapper", "snip", "bubble", "brush", "brackets", "headset", "chart"}


def _save(name, data):
    os.makedirs("/tmp/analyze_cache", exist_ok=True)
    with open(f"/tmp/analyze_cache/{name}.json", "w") as f:
        json.dump(data, f)


class TestKindStatic:
    def test_all_tools_have_valid_kind(self):
        assert set(TOOL_KINDS) == KINDS
        bad = [t["name"] for t in AI_TOOLS if t.get("kind") not in KINDS]
        assert not bad, bad

    def test_software_tools_brackets(self):
        se = [t for t in AI_TOOLS if t["professions"][0] == "software engineer"]
        assert se and all(t["kind"] == "brackets" for t in se)


class TestAnalyzeKind:
    def test_video_editor_kinds(self):
        r = requests.post(f"{BASE_URL}/api/analyze", data={"job_title": "Video Editor", "initials": "TST"}, timeout=TIMEOUT)
        assert r.status_code == 200, r.text
        d = r.json()
        _save("video_editor", d)
        assert d["tools"], "expected tools"
        for t in d["tools"]:
            assert t.get("kind") in KINDS, t
            assert isinstance(t["days"], int)
            assert t.get("brand_colour")
        assert "_id" not in d

    def test_software_engineer_brackets(self):
        r = requests.post(f"{BASE_URL}/api/analyze", data={"job_title": "Software Engineer", "initials": "TST"}, timeout=TIMEOUT)
        assert r.status_code == 200, r.text
        d = r.json()
        _save("software_engineer", d)
        assert d["tools"]
        kinds = [(t["name"], t.get("kind")) for t in d["tools"]]
        # Tools for SE might include multi-profession tools (e.g., Figma AI=brush) — report exact
        assert all(k == "brackets" for _, k in kinds), kinds

    def test_plumber_no_tools(self):
        r = requests.post(f"{BASE_URL}/api/analyze", data={"job_title": "Plumber", "initials": "TST"}, timeout=TIMEOUT)
        assert r.status_code == 200, r.text
        d = r.json()
        _save("plumber", d)
        assert d["tools"] == []
        assert d.get("replacement_name")
