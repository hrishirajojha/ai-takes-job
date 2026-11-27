# Iteration 20: /api/voice/batch returns {clips, meta}; stable ids; voice mapping; unknown speakers
import os
import requests
import pytest

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
URL = f"{BASE_URL}/api/voice/batch"


@pytest.fixture(scope="module")
def s():
    return requests.Session()


# Batch shape and meta mapping
def test_batch_meta_shape_and_voices(s):
    lines = [{"who": "bot", "text": "Morning. I'm the new hire."}, {"who": "you", "text": "I'm a copywriter."},
             {"who": "bot", "text": "Oh. I've read about you."}, {"who": "tool", "text": "Hello there friend."}]
    r = s.post(URL, json={"lines": lines}, timeout=60)
    assert r.status_code == 200
    d = r.json()
    assert set(d.keys()) == {"clips", "meta"}
    assert len(d["clips"]) == 4 and len(d["meta"]) == 4
    want = {"you": "ash", "bot": "sage", "tool": "fable"}
    for l, c, m in zip(lines, d["clips"], d["meta"]):
        assert isinstance(c, str) and len(c) == 24
        assert m == {"who": l["who"], "voice": want[l["who"]], "text": l["text"]}


# Same text+who -> same id; different who -> different id
def test_stable_ids(s):
    a = s.post(URL, json={"lines": [{"who": "bot", "text": "Morning. I'm the new hire."}]}, timeout=60).json()
    b = s.post(URL, json={"lines": [{"who": "bot", "text": "Morning. I'm the new hire."}]}, timeout=60).json()
    assert a["clips"][0] == b["clips"][0]
    c = s.post(URL, json={"lines": [{"who": "you", "text": "Morning. I'm the new hire."}]}, timeout=60).json()
    assert c["clips"][0] and c["clips"][0] != a["clips"][0]


# Unknown speaker -> null clip and null meta, others unaffected
def test_unknown_speaker_null(s):
    r = s.post(URL, json={"lines": [{"who": "alien", "text": "Hi there."}, {"who": "bot", "text": "Morning. I'm the new hire."}]}, timeout=60)
    assert r.status_code == 200
    d = r.json()
    assert d["clips"][0] is None and d["meta"][0] is None
    assert d["clips"][1] and d["meta"][1]["voice"] == "sage"


# Empty text -> null
def test_empty_text_null(s):
    d = s.post(URL, json={"lines": [{"who": "bot", "text": "   "}]}, timeout=30).json()
    assert d["clips"] == [None] and d["meta"] == [None]


# Clip file served as mp3; bad keys 404
def test_clip_file(s):
    d = s.post(URL, json={"lines": [{"who": "bot", "text": "Morning. I'm the new hire."}]}, timeout=60).json()
    r = s.get(f"{BASE_URL}/api/voice/{d['clips'][0]}.mp3", timeout=30)
    assert r.status_code == 200 and r.headers["content-type"].startswith("audio/mpeg") and len(r.content) > 2000
    assert s.get(f"{BASE_URL}/api/voice/zzz.mp3", timeout=30).status_code == 404
    assert s.get(f"{BASE_URL}/api/voice/{'0' * 24}.mp3", timeout=30).status_code == 404


# Over 16 lines rejected
def test_batch_limit(s):
    r = s.post(URL, json={"lines": [{"who": "bot", "text": f"x{i}"} for i in range(17)]}, timeout=30)
    assert r.status_code == 422
