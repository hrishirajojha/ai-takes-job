# Iteration 22: Claude Haiku scan speed + timing field + schema intact; title-casing of acronyms
import os
import time
import json
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
OUT = "/app/test_reports/pytest/it22_timings.jsonl"

RESUME = ("Jane Doe - Senior Dentist. 9 years of general dentistry at Smile Clinic. Performed fillings, crowns, root canals "
          "and cleanings for 20+ patients a day. Read and interpreted X-rays, wrote treatment plans, managed two hygienists, "
          "handled patient billing questions and insurance pre-authorisations. Introduced digital charting and reduced "
          "paperwork by 40%. Skills: patient care, diagnostics, Dentrix, team leadership, scheduling, written reports.")


def _scan(data):
    t = time.time()
    r = requests.post(f"{BASE_URL}/api/analyze", data=data, timeout=90)
    wall = round((time.time() - t) * 1000)
    rec = {"data": {k: v[:30] for k, v in data.items()}, "status": r.status_code, "wall_ms": wall}
    if r.status_code == 200:
        j = r.json()
        rec.update(timing=j.get("timing"), title=j.get("job_title"), days=j.get("days"),
                   tools=len(j.get("tools") or []), pu=len(j.get("power_ups") or []), bl=len(j.get("boss_lines") or []))
    with open(OUT, "a") as f:
        f.write(json.dumps(rec) + "\n")
    return r, wall


@pytest.fixture(scope="module")
def scans():
    out = {}
    for key, data in [("dentist", {"job_title": "dentist"}), ("hr", {"job_title": "hr manager"}), ("resume", {"text": RESUME})]:
        out[key] = _scan(data)
        time.sleep(2)
    return out


# Quick-play scans: timing present, under target, schema intact
class TestQuickPlay:
    @pytest.mark.parametrize("key", ["dentist", "hr"])
    def test_quick_schema_and_timing(self, scans, key):
        r, wall = scans[key]
        if r.status_code == 429:
            pytest.skip("rate limited")
        assert r.status_code == 200, r.text[:300]
        j = r.json()
        t = j.get("timing")
        assert t and {"ai", "match", "server_total"} <= set(t), t
        assert isinstance(j["days"], int) and j["days"] > 0
        assert len(j.get("power_ups") or []) == 3
        assert len(j.get("boss_lines") or []) >= 1
        assert t["server_total"] < 5000, f"quick server_total {t['server_total']}ms"

    def test_hr_title_caps(self, scans):
        r, _ = scans["hr"]
        if r.status_code != 200:
            pytest.skip("no result")
        assert "HR" in r.json()["job_title"], r.json()["job_title"]


# Resume (pasted text) scan under 8s
class TestResume:
    def test_resume_timing(self, scans):
        r, wall = scans["resume"]
        if r.status_code == 429:
            pytest.skip("rate limited")
        assert r.status_code == 200, r.text[:300]
        j = r.json()
        assert j.get("mode") == "full"
        assert len(j.get("power_ups") or []) == 3
        assert j["timing"]["server_total"] < 8000, j["timing"]
