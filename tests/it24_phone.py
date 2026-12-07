# Iteration 24: phone optimisation walk (perf tiers, tap targets, text size, native share). Paste into browser_automation.
import json, asyncio
BASE = "https://ai-takes-job--5zm8tzlw.preview.emergentagent.com"

METRICS = r"""(tid) => {
  const root = tid ? document.querySelector(`[data-testid="${tid}"]`) : document.body;
  const W = innerWidth, H = innerHeight, de = document.documentElement;
  const out = {tid, found: !!root, sh: de.scrollHeight, sw: de.scrollWidth, ih: H, iw: W, cut: [], small: [], text: [], names: []};
  if (!root) return out;
  const vis = (el) => { const r = el.getBoundingClientRect(); if (r.right < -100 || r.left > W + 100) return false; const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0'; };
  const name = (el) => el.dataset.testid || el.getAttribute('aria-label') || (el.textContent||'').trim().slice(0,30) || el.tagName;
  root.querySelectorAll('button, a, input, [role=button]').forEach((el) => {
    if (!vis(el) || el.type === 'file' || el.closest('.sr-only') || el.closest('[aria-hidden=true]')) return;
    if (el.dataset.testid === 'lights-off-intro') return;
    const r = el.getBoundingClientRect();
    if (r.left < -0.5 || r.top < -0.5 || r.right > W + 0.5 || r.bottom > H + 0.5) out.cut.push(`${name(el)} [${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}]`);
    if (r.height < 43.5 || r.width < 43.5) out.small.push(`${name(el)} ${Math.round(r.width)}x${Math.round(r.height)}`);
  });
  [root, ...root.querySelectorAll('*')].forEach((el) => {
    if (!vis(el) || el.closest('.sr-only') || el.closest('[aria-hidden=true]')) return;
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    if ((el.dataset.testid||'').startsWith('powerup-skill-')) { out.names.push({t: el.textContent, fs, sh: el.scrollHeight, ch: el.clientHeight, sw: el.scrollWidth, cw: el.clientWidth, lines: Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)), to: getComputedStyle(el).textOverflow, tt: getComputedStyle(el).textTransform}); return; }
    if (fs < 14) out.text.push(`${(el.textContent||'').trim().slice(0,30)} ${fs}`);
  });
  return out;
}"""

async def route_analyze(route):
    await asyncio.sleep(2)
    await route.fulfill(status=200, content_type='application/json', body=DATA)


async def main(page, VW=390, VH=844, FIX='/tmp/an_teacher.json', NATIVE=True, DSF=3, SHOTS=False, WEAK=False, IDLE=0):
    global DATA
    DATA = open(FIX).read()
    errs = []
    browser = page.context.browser
    ctx = await browser.new_context(viewport={"width": VW, "height": VH}, has_touch=True, is_mobile=True, device_scale_factor=DSF,
        user_agent="Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36")
    p = await ctx.new_page()
    p.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    p.on("requestfailed", lambda r: errs.append("REQFAIL " + r.url[:120] + " " + str(r.failure)))
    async def shot(path):
        if not SHOTS: return
        try: await p.screenshot(path=path, quality=40, full_page=False, timeout=15000, animations="disabled")
        except Exception as e: print("screenshot skipped", path, str(e)[:60])
    p.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)))
    await p.route('**/api/analyze', route_analyze)
    if not NATIVE:
        await p.add_init_script("navigator.canShare=()=>false;")
    if WEAK:
        await p.add_init_script("Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>4}); Object.defineProperty(navigator,'deviceMemory',{get:()=>2});")
    if NATIVE:
        await p.add_init_script("""navigator.canShare=()=>true; navigator.share=(d)=>{window.__shared=d; window.__sharedInfo={n:d.files.length,name:d.files[0].name,type:d.files[0].type,size:d.files[0].size,isFile:d.files[0] instanceof File,title:d.title,text:d.text}; return Promise.resolve()};""")

    async def m(tid, label=None):
        r = await p.evaluate(METRICS, tid)
        ok = r['sh'] <= r['ih'] and r['sw'] <= r['iw']
        print(f"[{VW}x{VH}] {label or tid}: found={r['found']} scroll {r['sh']}/{r['ih']} {r['sw']}/{r['iw']} -> {'OK' if ok else 'SCROLL FAIL'}")
        for k in ['cut', 'small', 'text', 'names']:
            if r[k]: print(f"   {k}: {r[k]}")
        return r

    async def waitfor(sel, t=60):
        for _ in range(t * 4):
            if await p.evaluate(f"!!document.querySelector('{sel}')"): return True
            await p.wait_for_timeout(250)
        return False

    async def click(tid):
        return await p.evaluate(f"(()=>{{const e=document.querySelector('[data-testid=\"{tid}\"]'); if(!e) return false; e.click(); return true;}})()")

    try:
        await p.goto(BASE, wait_until='domcontentloaded')
        await waitfor('[data-testid="lights-off-intro"]', 30)
        await p.wait_for_timeout(3000)
        info = await p.evaluate("""(()=>({three: typeof window.THREE, rev: window.THREE&&THREE.REVISION, composer: !!(window.THREE&&THREE.EffectComposer), vp: document.querySelector('meta[name=viewport]').content, coarse: matchMedia('(pointer: coarse)').matches, cores: navigator.hardwareConcurrency, mem: navigator.deviceMemory, dpr: devicePixelRatio,
          cv: (()=>{const c=document.querySelector('[data-testid=desk-scene-canvas]'); return c?[c.width,c.height,c.clientWidth,c.clientHeight]:null})(),
          fontLink: [...document.querySelectorAll('link[href*="Exo"]')].map(l=>l.media)}))()""")
        print("LOAD", json.dumps(info))
        await shot('.screenshots/it24_dark.jpg')
        try:
            await p.tap('[data-testid="lights-off-intro"]', timeout=8000); print("lamp: real tap ok")
        except Exception:
            print("lamp: real tap timed out (headless slow) -> dispatch pointerdown"); await p.dispatch_event('[data-testid="lights-off-intro"]', 'pointerdown')
        ok = await waitfor('[data-testid="title-screen"]', 15)
        print("LAMP tap -> title:", ok)
        await p.wait_for_timeout(5000)
        fonts = await p.evaluate("""(async()=>{await document.fonts.ready; const loaded=[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family); const b=document.querySelector('[data-testid=quick-play-job-input]'); return {loaded:[...new Set(loaded)], exo: document.fonts.check('600 16px "Exo 2"'), inputFont: b&&getComputedStyle(b).fontFamily}})()""")
        print("FONTS", json.dumps(fonts))
        await m('title-screen')
        await shot('.screenshots/it24_title.jpg')
        for k in range(IDLE // 15):
            await p.wait_for_timeout(15000)
            print(f"IDLE t+{(k+1)*15}s canvas", await p.evaluate("(()=>{const c=document.querySelector('[data-testid=desk-scene-canvas]');return [c.width,c.clientWidth,(c.width/c.clientWidth).toFixed(2)]})()"))
        if IDLE: await shot('.screenshots/it24_idle.jpg'); await m('title-screen', 'title after idle')
        await p.fill('[data-testid="quick-play-job-input"]', 'Teacher')
        await click('quick-play-start-button')
        if await waitfor('[data-testid="scanning-screen"]', 15):
            await p.wait_for_timeout(800); await m('scanning-screen')
        await waitfor('[data-testid="reveal-screen"]', 60)
        await p.wait_for_timeout(2500)
        await m('reveal-screen', 'reveal (dialogue)')
        for _ in range(8):
            if await p.evaluate("!!document.querySelector('[data-testid=press-start-continue-button]')"): break
            await click('dialogue-skip-button'); await p.wait_for_timeout(1500)
        await waitfor('[data-testid="game-over-block"]', 20)
        await p.wait_for_timeout(1500)
        r = await m('reveal-screen', 'result card')
        print("RESULT days-number:", await p.evaluate("document.querySelector('[data-testid=days-number]')?.textContent"))
        await shot('.screenshots/it24_result.jpg')
        print("RESULT link sizes (offset):", await p.evaluate("['watch-again-button','scan-my-resume-button','press-start-continue-button','result-share-button'].map(t=>{const e=document.querySelector(`[data-testid=${t}]`);if(!e)return t+':none';const r=e.getBoundingClientRect();return `${t}: offset ${e.offsetWidth}x${e.offsetHeight} rect ${Math.round(r.width)}x${Math.round(r.height)} anc-transform ${(()=>{let x=e,o=[];while(x){const tf=getComputedStyle(x).transform;if(tf&&tf!=='none')o.push((x.dataset.testid||x.className.toString().slice(0,20))+':'+tf);x=x.parentElement}return o.join('|')})()}`})"))
        await click('press-start-continue-button')
        ok = await waitfor('[data-testid="powerup-step"]', 20)
        print("RESULT -> POWER-UPS (lazy) opened:", ok)
        await p.wait_for_timeout(2500)
        await m('powerups-screen')
        await shot('.screenshots/it24_powerups.jpg')
        print("EQUIP ALL clicked:", await click('equip-all-button'))
        for _ in range(30):
            if await p.evaluate("[0,1,2].every(i=>!!document.querySelector(`[data-testid=powerup-equipped-${i}]`))"): break
            await p.wait_for_timeout(500)
        print("equipped:", await p.evaluate("[0,1,2].map(i=>!!document.querySelector(`[data-testid=powerup-equipped-${i}]`))"), "hud:", await p.evaluate("document.querySelector('[data-testid=powerups-hud-days]')?.textContent"))
        await m('powerups-screen', 'powerups after equip')
        await click('powerups-next-button')
        await waitfor('[data-testid="share-step"]', 10)
        btn = '[data-testid="share-my-game-over-button"]'
        await p.wait_for_timeout(300)
        s0 = await p.evaluate(f"(()=>{{const b=document.querySelector('{btn}');return {{dis:b.disabled, txt:b.textContent.trim(), spin:!!b.querySelector('.animate-spin')}}}})()")
        print("SHARE initial", s0)
        ready = False
        for i in range(120):
            st = await p.evaluate(f"(()=>{{const b=document.querySelector('{btn}');return {{dis:b.disabled, txt:b.textContent.trim()}}}})()")
            if not st['dis']: ready = True; print(f"SHARE ready after ~{i*0.5}s", st); break
            await p.wait_for_timeout(500)
        print("SHARE became enabled:", ready)
        bb = await p.evaluate(f"(()=>{{const b=document.querySelector('{btn}');const r=b.getBoundingClientRect();return [r.width,r.height,b.scrollHeight,b.clientHeight]}})()")
        print("SHARE btn box", bb, "visible label:", await p.evaluate(f"document.querySelector('{btn}').innerText.trim()"))
        await m('share-step')
        await shot('.screenshots/it24_share.jpg')
        await click('share-my-game-over-button')
        if not NATIVE:
            ok = await waitfor('[data-testid="share-sheet"]', 10)
            await p.wait_for_timeout(800)
            print("FALLBACK sheet open:", ok, await p.evaluate("['share-linkedin-button','share-whatsapp-button','share-download-button','share-challenge-team-button'].map(t=>{const e=document.querySelector(`[data-testid=${t}]`);return t+':'+(e?e.innerText.trim():'MISSING')})"))
            await m('share-sheet')
            await shot('.screenshots/it24_sheet.jpg')
        for _ in range(20 if NATIVE else 1):
            if await p.evaluate("!!window.__sharedInfo"): break
            await p.wait_for_timeout(500)
        si = await p.evaluate("window.__sharedInfo || null")
        print("NATIVE SHARE", json.dumps(si))
        if si:
            print("  PNG File >50KB:", si['isFile'] and si['type'] == 'image/png' and si['size'] > 50000, "| link in text:", BASE in (si['text'] or ''))
        print("sheet opened (should be False):", await p.evaluate("!!document.querySelector('[data-testid=share-sheet]')"))
        print("CANVAS end", await p.evaluate("(()=>{const c=document.querySelector('[data-testid=desk-scene-canvas]');return [c.width,c.height,c.clientWidth,c.clientHeight, (c.width/c.clientWidth).toFixed(2)]})()"))
    except Exception as e:
        print("ERROR", e)
        try: await shot('.screenshots/it24_err.jpg')
        except Exception: pass
    print("CONSOLE ERRORS:", errs[:15])
    await ctx.close()

# usage in browser_automation: ns={}; exec(open('/app/tests/it24_phone.py').read(), ns); await ns['main'](page, 390, 844)
