# Iteration 19: faster flow — analyze speed (no 2nd LLM shorten call), roast line length, fixed voice preload, leaderboard
import os
import time
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")

FIXED = [
    ("bot", "Morning. I'm the new hire."), ("bot", "Meet your replacements."), ("bot", "Meet your replacement."),
    ("you", "Can I appeal?"), ("you", "That's… fast."), ("you", "I have a mortgage."),
    ("bot", "Fine. You're harder to replace."), ("you", "Mine now."), ("you", "Easy. Probably."), ("you", "Okay. I'm in."),
]


@pytest.fixture(scope="module")
def analyzed():
    t = time.time()
    r = requests.post(f"{BASE_URL}/api/analyze", data={"job_title": "TEST_Copywriter"}, timeout=90)
    return r, time.time() - t


# Analyze: quick play returns a full result fast with a short roast line first
class TestAnalyze:
    def test_status_and_speed(self, analyzed):
        r, dur = analyzed
        if r.status_code == 429:
            pytest.skip("rate limited")
        assert r.status_code == 200, r.text[:300]
        assert dur < 20, f"analyze took {dur:.1f}s"

    def test_roast_line_short(self, analyzed):
        r, _ = analyzed
        if r.status_code != 200:
            pytest.skip("no result")
        bl = r.json().get("boss_lines") or []
        assert bl and isinstance(bl[0], str)
        assert len(bl[0].split()) <= 11, bl[0]

    def test_three_tools_with_days(self, analyzed):
        r, _ = analyzed
        if r.status_code != 200:
            pytest.skip("no result")
        d = r.json()
        assert len(d["tools"]) == 3
        assert all(isinstance(t["days"], int) and t["days"] > 0 for t in d["tools"])
        assert d["tools"][0]["days"] == d["days"] or d["days"] > 0


# Voice: fixed lines batch-preload returns a clip per line, and clips are fetchable
class TestVoice:
    def test_fixed_lines_batch(self):
        r = requests.post(f"{BASE_URL}/api/voice/batch", json={"lines": [{"who": w, "text": t} for w, t in FIXED]}, timeout=90)
        assert r.status_code == 200, r.text[:200]
        clips = r.json()["clips"]
        assert len(clips) == len(FIXED)
        assert all(clips), clips
        a = requests.get(f"{BASE_URL}/api/voice/{clips[0]}.mp3", timeout=30)
        assert a.status_code == 200 and len(a.content) > 1000


# Leaderboard still works
class TestLeaderboard:
    def test_leaderboard(self):
        r = requests.get(f"{BASE_URL}/api/leaderboard", timeout=20)
        assert r.status_code == 200
        assert isinstance(r.json(), (list, dict))
