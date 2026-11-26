# Iteration 11: /api/voice/batch cached clips + index alignment + rate limiter logic, title_case acronyms
import os, sys, time
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL').rstrip('/')
sys.path.insert(0, '/app/backend')


# Voice batch: cached fixed lines return ids, empty lines return None at same index
class TestVoiceBatch:
    def test_cached_fixed_lines(self):
        r = requests.post(f"{BASE_URL}/api/voice/batch", json={"lines": [
            {"who": "bot", "text": "Rounding down. Sorry."},
            {"who": "you", "text": ""},
            {"who": "you", "text": "So who's coming for my job?"},
        ]}, timeout=60)
        assert r.status_code == 200
        clips = r.json()["clips"]
        assert len(clips) == 3
        assert isinstance(clips[0], str) and len(clips[0]) == 24
        assert clips[1] is None
        assert isinstance(clips[2], str)
        mp3 = requests.get(f"{BASE_URL}/api/voice/{clips[0]}.mp3", timeout=30)
        assert mp3.status_code == 200 and len(mp3.content) > 1000

    def test_too_many_lines_rejected(self):
        r = requests.post(f"{BASE_URL}/api/voice/batch", json={"lines": [{"who": "bot", "text": "x"}] * 17}, timeout=30)
        assert r.status_code == 422

    def test_bad_key_404(self):
        r = requests.get(f"{BASE_URL}/api/voice/nope.mp3", timeout=30)
        assert r.status_code == 404


# voice_allowed: 40 per IP per window, then blocked; other IPs unaffected
class TestVoiceLimiter:
    def test_limit(self):
        import server
        ip = f"TEST_{time.time()}"
        ok = [server.voice_allowed(ip) for _ in range(server.VOICE_LIMIT)]
        assert all(ok)
        assert server.voice_allowed(ip) is False
        assert server.voice_allowed(ip + "_other") is True
        server._voice_usage.pop(ip, None); server._voice_usage.pop(ip + "_other", None)

    def test_window_expiry(self):
        import server
        ip = f"TEST_old_{time.time()}"
        server._voice_usage[ip] = [time.time() - server.VOICE_WINDOW - 5] * server.VOICE_LIMIT
        assert server.voice_allowed(ip) is True
        server._voice_usage.pop(ip, None)


# title_case acronyms (OG images)
@pytest.mark.parametrize("src,exp", [
    ("UGC CREATOR", "UGC Creator"), ("hr manager", "HR Manager"), ("seo specialist", "SEO Specialist"),
    ("qa engineer", "QA Engineer"), ("ux/ui designer", "UX/UI Designer"), ("ceo", "CEO"), ("cfo", "CFO"),
    ("cto", "CTO"), ("pr manager", "PR Manager"), ("ml engineer", "ML Engineer"), ("ai trainer", "AI Trainer"),
    ("b2b saas sales", "B2B SaaS Sales"),
])
def test_title_case(src, exp):
    import server
    assert server.title_case(src) == exp


def test_og_image_renders():
    r = requests.get(f"{BASE_URL}/api/og/default.png", timeout=30)
    assert r.status_code == 200 and r.headers["content-type"].startswith("image/png")
