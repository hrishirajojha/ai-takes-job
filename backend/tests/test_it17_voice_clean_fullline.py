# Iteration 17: TTS text cleaning, voice clip fetch, complete spoken sentences in analyze
import os
import re
import pytest
import requests
from pymongo import MongoClient
from bson import ObjectId
from dotenv import dotenv_values

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
ENV = dotenv_values("/app/backend/.env")
DB = MongoClient(ENV["MONGO_URL"])[ENV["DB_NAME"]]
END = re.compile(r"[.!?…—][\"')]*$")


# Voice batch: messy text -> clip id; mp3 served
def test_voice_batch_clean_text():
    r = requests.post(f"{BASE_URL}/api/voice/batch", json={"lines": [{"who": "bot", "text": "Café & bar 🎨 “quotes”"}]}, timeout=60)
    assert r.status_code == 200, r.text
    clips = r.json()["clips"]
    assert len(clips) == 1 and isinstance(clips[0], str) and re.fullmatch(r"[0-9a-f]{24}", clips[0])
    a = requests.get(f"{BASE_URL}/api/voice/{clips[0]}.mp3", timeout=30)
    assert a.status_code == 200
    assert a.headers["content-type"].startswith("audio/mpeg")
    assert len(a.content) > 1000


# Same clip id for pre-cleaned text (server cleans identically to frontend ttsText)
def test_voice_key_matches_clean():
    import sys
    sys.path.insert(0, "/app/backend")
    from server import tts_clean
    assert tts_clean("Café & bar 🎨 “quotes”") == 'Café and bar "quotes"'
    a = requests.post(f"{BASE_URL}/api/voice/batch", json={"lines": [{"who": "bot", "text": "Café & bar 🎨 “quotes”"}, {"who": "bot", "text": 'Café and bar "quotes"'}]}, timeout=60).json()["clips"]
    assert a[0] == a[1]


def test_voice_bad_key_404():
    assert requests.get(f"{BASE_URL}/api/voice/zzzz.mp3", timeout=15).status_code == 404


def test_full_line_helper():
    import sys
    sys.path.insert(0, "/app/backend")
    from server import full_line
    assert full_line("hello there") == "hello there."
    assert full_line("Wait—") == "Wait—"
    assert full_line("Done!") == "Done!"


# Quick Play analyze: spoken lines are complete sentences
def test_quick_play_lines_complete():
    r = requests.post(f"{BASE_URL}/api/analyze", data={"job_title": "Video Editor", "initials": "TST"}, timeout=120)
    assert r.status_code == 200, r.text
    d = r.json()
    try:
        lines = [t.get("line") for t in d["tools"]] + [t.get("intro") for t in d["tools"]] + list(d.get("boss_lines") or [])
        print("LINES:", lines)
        bad = [l for l in lines if l and not END.search(l.strip())]
        assert not bad, bad
        assert all(l for l in lines), "empty spoken line"
    finally:
        sid = d.get("score_id")
        if sid and ObjectId.is_valid(sid):
            DB.scores.delete_one({"_id": ObjectId(sid)})
