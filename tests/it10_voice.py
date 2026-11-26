# Iteration 10: voice-over flow (sound on/off), caption timings, network voice requests, console errors
import json, os, time
page = None


async def ev(js):
    return await page.evaluate(js)


async def vis(tid):
    return await ev(f"(()=>{{const e=document.querySelector('[data-testid=\"{tid}\"]'); if(!e) return false; const r=e.getBoundingClientRect(); return r.width>0&&r.height>0;}})()")


async def waitfor(tid, t=60):
    for _ in range(int(t * 4)):
        if await vis(tid):
            return True
        await page.wait_for_timeout(250)
    return False


async def run(p, w=1440, h=900, sound=False, mock=True, click_next_at=None, query=""):
    global page
    page = p
    await page.set_viewport_size({"width": w, "height": h})
    errors, voice_reqs = [], []
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(f"PAGEERROR {e}"))
    page.on("request", lambda r: voice_reqs.append((round(time.time(), 2), r.method, r.url.split('/api/')[-1])) if '/api/voice' in r.url else None)
    if mock:
        data = open('/tmp/analyze_it9.json').read()

        async def fake(route):
            await page.wait_for_timeout(2500)
            await route.fulfill(status=200, content_type='application/json', body=data)
        await page.route('**/api/analyze', fake)
    await page.add_init_script("""(()=>{window.__caps=[];let last=null;const tick=()=>{const e=document.querySelector('[data-testid="dialogue-caption"]');const t=e?e.innerText.replace(/\\n/g,' / '):null;if(t!==last){window.__caps.push([Math.round(performance.now()),t]);last=t;}requestAnimationFrame(tick);};requestAnimationFrame(tick);
      const ap=AudioBufferSourceNode.prototype.start;window.__plays=[];AudioBufferSourceNode.prototype.start=function(...a){window.__plays.push([Math.round(performance.now()),this.buffer&&+this.buffer.duration.toFixed(2),this.playbackRate.value]);return ap.apply(this,a);};})()""")
    await page.goto(os.environ['APP_URL'] + query, wait_until='domcontentloaded')
    await waitfor('quick-play-job-input', 20)
    await page.wait_for_timeout(2500)
    print('sound initial aria-pressed', await page.get_attribute('[data-testid="sound-toggle-button"]', 'aria-pressed'))
    if query:
        await page.mouse.click(w // 2, 60)
        await page.wait_for_timeout(500)
        print('after first click aria-pressed', await page.get_attribute('[data-testid="sound-toggle-button"]', 'aria-pressed'))
    if sound:
        await page.click('[data-testid="sound-toggle-button"]')
        await page.wait_for_timeout(300)
        print('after toggle aria-pressed', await page.get_attribute('[data-testid="sound-toggle-button"]', 'aria-pressed'),
              'session', await ev("sessionStorage.getItem('dbai-sound')"), 'ctx', await ev("typeof window.AudioContext"))
    await page.fill('[data-testid="quick-play-job-input"]', 'Graphic Designer')
    await page.click('[data-testid="quick-play-start-button"]')
    await waitfor('initials-screen', 15)
    await page.wait_for_timeout(500)
    print('initials focus', await ev("document.activeElement?.dataset?.testid"))
    await page.keyboard.type('QAX', delay=60)
    print('initials typed', await ev("""[0,1,2].map(i=>document.querySelector(`[data-testid="initials-slot-${i}"]`)?.value)"""))
    t_ok = time.time()
    await page.click('[data-testid="initials-ok-button"]')
    caps = []
    scan = []
    while time.time() - t_ok < 90 and not await vis('reveal-screen'):
        s = await ev("""(()=>{const e=document.querySelector('[data-testid="scan-current-line"]'); return e? e.innerText.replace(/\\n/g,' / '):null;})()""")
        if s and (not scan or scan[-1][1] != s):
            scan.append([round(time.time() - t_ok, 1), s[-50:]])
        await page.wait_for_timeout(150)
    print('scan lines', scan)
    t_rev = time.time()
    print(f'reveal after {t_rev - t_ok:.1f}s')
    clicked = False
    while time.time() - t_rev < 120:
        if await vis('game-over-block'):
            break
        c = await ev("""(()=>{const e=document.querySelector('[data-testid="dialogue-caption"]'); return e? e.innerText.replace(/\\n/g,' / '):null;})()""")
        now = time.time()
        if c and (not caps or caps[-1][1] != c):
            caps.append([round(now - t_rev, 1), c])
            if click_next_at is not None and len(caps) == click_next_at and not clicked:
                await page.wait_for_timeout(600)
                tc = time.time()
                await page.click('[data-testid="dialogue-next-button"]')
                for _ in range(20):
                    c2 = await ev("""(()=>{const e=document.querySelector('[data-testid="dialogue-caption"]'); return e? e.innerText.replace(/\\n/g,' / '):null;})()""")
                    if c2 != c:
                        break
                    await page.wait_for_timeout(50)
                print(f'NEXT click advanced in {time.time() - tc:.2f}s ->', c2)
                clicked = True
        await page.wait_for_timeout(100)
    prev = 0
    for i, c in enumerate(caps):
        nxt = caps[i + 1][0] if i + 1 < len(caps) else None
        print('cap', c[0], f'dur={round(nxt - c[0], 1) if nxt else "-"}', c[1][:80])
    print('game-over visible', await vis('game-over-block'), 'total', round(time.time() - t_rev, 1))
    print('voice requests:', len(voice_reqs), [v[1] + ' ' + v[2] for v in voice_reqs][:6], '...')
    print('batch posts', sum(1 for v in voice_reqs if 'batch' in v[2]), 'mp3 gets', sum(1 for v in voice_reqs if v[2].endswith('.mp3')))
    print('console errors', errors[:10])
    jc = await ev("window.__caps")
    jc = [c for c in jc if c[1]]
    for i, c in enumerate(jc):
        print('JS cap', c[0], 'dur_ms', (jc[i + 1][0] - c[0]) if i + 1 < len(jc) else '-', c[1][:70])
    print('audio plays [t, bufdur, rate]', await ev("window.__plays"))
    return caps
