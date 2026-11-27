# Reload voice audit helper (paste into browser_automation). Writes one JSON line per run to /app/test_reports/voice_runs.jsonl
import time, json
URL = "https://ai-takes-job--5zm8tzlw.preview.emergentagent.com"
browser = page.context.browser
INIT = """(()=>{window.__gaps=[];let l=performance.now();const f=()=>{const n=performance.now();if(n-l>400)window.__gaps.push([Math.round(l),Math.round(n-l)]);l=n;requestAnimationFrame(f)};requestAnimationFrame(f);})()"""
Q = "JSON.stringify({tap:window.__tap,gaps:window.__gaps,log:window.__dbaiVoiceLog.map(e=>({s:e.speaker,c:e.caption,t:e.tts,v:e.voice,p:e.played,k:e.karaoke,d:e.dur,e:e.endedAt,st:e.stoppedAt,i:e.issue,pre:e.preloaded,at:Math.round(e.startAt)}))})"
IPHONE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
PIXEL_UA = "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36"


async def run(tag, job, vp, mobile=False, ua=None, dsf=3):
    t0 = time.time()
    opts = {"viewport": vp}
    if mobile:
        opts.update({"is_mobile": True, "has_touch": True, "device_scale_factor": dsf, "user_agent": ua})
    ctx = await browser.new_context(**opts)
    await ctx.add_init_script(INIT)
    p = await ctx.new_page()
    out = {"tag": tag, "job": job, "vp": vp}
    async def on_resp(r):
        if "/api/analyze" in r.url:
            try:
                out["analyze_done_at"] = await p.evaluate("Math.round(performance.now())")
                out["analyze_status"] = r.status
            except Exception:
                pass
    p.on("response", on_resp)
    try:
        await p.goto(URL, wait_until="domcontentloaded", timeout=60000)
        await p.wait_for_selector('[data-testid=lights-off-intro]', state='attached', timeout=60000)
        await p.wait_for_timeout(3000)
        await p.evaluate("window.__tap=Math.round(performance.now())")
        if mobile:
            await p.touchscreen.tap(vp["width"] // 2, vp["height"] // 2)
        else:
            await p.keyboard.press("Space")
        await p.wait_for_selector('[data-testid=quick-play-job-input]', state='attached', timeout=60000)
        await p.wait_for_timeout(1500)
        await p.fill('[data-testid=quick-play-job-input]', job)
        await p.wait_for_timeout(1200)
        await p.click('[data-testid=quick-play-start-button]', force=True, timeout=20000)
        await p.wait_for_selector('[data-testid=reveal-screen]', state='attached', timeout=90000)
        await p.wait_for_timeout(2500)
        out.update(json.loads(await p.evaluate(Q)))
    except Exception as ex:
        out["err"] = str(ex)[:200]
        try:
            out.update(json.loads(await p.evaluate(Q)))
        except Exception:
            pass
    out["secs"] = round(time.time() - t0)
    open("/app/test_reports/voice_runs.jsonl", "a").write(json.dumps(out) + "\n")
    rows = [f"{e['s']}|{e['c']}|p={e['p']} k={e['k']} d={e['d']} e={e['e']} st={e['st']} i={e['i']}" for e in out.get("log", [])[:5]]
    print("RUN", tag, job, out["secs"], out.get("err", ""), "analyze_at", out.get("analyze_done_at"), out.get("analyze_status"), " || ".join(f"{r} at={e.get('at')}" for r, e in zip(rows, out.get("log", []))))
    await ctx.close()
