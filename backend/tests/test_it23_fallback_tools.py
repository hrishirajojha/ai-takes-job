# Iteration 23: every job (Singer, UGC Creator, no-match Astronaut) gets 3 replacement tools
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
GENERIC = {"ChatGPT", "Gemini", "Microsoft 365 Copilot", "Claude", "Perplexity"}


@pytest.mark.parametrize("job", ["Singer", "UGC Creator", "Astronaut"])
def test_job_gets_three_tools(job):
    r = requests.post(f"{BASE_URL}/api/analyze", data={"job_title": job}, timeout=60)
    assert r.status_code == 200, r.text
    d = r.json()
    print(job, d.get("days"), [(t["name"], t["days"], t["task_it_eats"]) for t in d.get("tools", [])], d.get("timing"))
    tools = d["tools"]
    assert len(tools) == 3
    for t in tools:
        assert t["name"] and isinstance(t["days"], int) and t["task_it_eats"]
    days = [t["days"] for t in tools]
    assert len(set(days)) == 3, days
    assert days == sorted(days)
    assert d["days"] == tools[0]["days"]
    assert len(d.get("power_ups", [])) == 3
    if job == "Astronaut":
        print("astronaut tools generic?", [t["name"] in GENERIC for t in tools])
