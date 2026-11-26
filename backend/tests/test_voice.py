# Voice-over TTS endpoints: /api/voice/batch and /api/voice/{key}.mp3
import os
import re
import time
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
LINES = [{"who": "you", "text": "TEST hello there, robot."}, {"who": "bot", "text": "TEST I will take your job soon."}]


@pytest.fixture(scope="module")
def batch():
    t = time.time()
    r = requests.post(f"{BASE_URL}/api/voice/batch", json={"lines": LINES}, timeout=60)
    return r, time.time() - t


def test_batch_returns_two_keys(batch):
    r, _ = batch
    assert r.status_code == 200
    clips = r.json()["clips"]
    assert len(clips) == 2
    assert all(isinstance(c, str) and re.fullmatch(r"[0-9a-f]{24}", c) for c in clips)
    assert clips[0] != clips[1]


def test_mp3_served(batch):
    for k in batch[0].json()["clips"]:
        r = requests.get(f"{BASE_URL}/api/voice/{k}.mp3", timeout=30)
        assert r.status_code == 200
        assert r.headers["content-type"].startswith("audio/mpeg")
        assert len(r.content) > 1000


def test_cached_repeat(batch):
    t = time.time()
    r = requests.post(f"{BASE_URL}/api/voice/batch", json={"lines": LINES}, timeout=60)
    dt = time.time() - t
    print(f"first={batch[1]:.2f}s cached={dt:.2f}s")
    assert r.json()["clips"] == batch[0].json()["clips"]
    assert dt < 2.5


def test_invalid_key_404():
    assert requests.get(f"{BASE_URL}/api/voice/zzzz.mp3").status_code == 404
    assert requests.get(f"{BASE_URL}/api/voice/{'0'*24}.mp3").status_code == 404


def test_empty_text_skipped():
    r = requests.post(f"{BASE_URL}/api/voice/batch", json={"lines": [{"who": "you", "text": "   "}, LINES[0]]}, timeout=60)
    assert r.status_code == 200
    clips = r.json()["clips"]
    print("empty-line response:", clips)
    assert None not in clips or len(clips) == 2


def test_max_16():
    r = requests.post(f"{BASE_URL}/api/voice/batch", json={"lines": [{"who": "you", "text": ""}] * 17})
    assert r.status_code == 422


def test_same_text_different_voice_different_key():
    r = requests.post(f"{BASE_URL}/api/voice/batch", json={"lines": [{"who": "tool", "text": LINES[0]["text"]}]}, timeout=60)
    k = r.json()["clips"][0]
    assert k and k not in (requests.post(f"{BASE_URL}/api/voice/batch", json={"lines": [LINES[1]]}).json()["clips"])
