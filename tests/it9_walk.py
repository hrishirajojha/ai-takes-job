# Iteration 9 walk: initials, quick-play busy state, reveal caption/pills, result card, power-ups boost, hi-scores, share first click, share card
import json, os

SAVE = '/tmp/analyze_it9.json'
R = {}
page = None


def log(k, v):
    R[k] = v
    print(f"{k}: {v}")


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


async def run(p, w, h, real=False, typed='thr', empty_ok=False):
    global page
    page = p
    R.clear()
    await page.set_viewport_size({"width": w, "height": h})
    posted = []
    if not real:
        data = open(SAVE).read()

        async def fake(route):
            posted.append(route.request.post_data or '')
            await page.wait_for_timeout(2500)
            await route.fulfill(status=200, content_type='application/json', body=data)
        await page.route('**/api/analyze', fake)
        await page.route('**/api/scores/*/boost', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps({"days": 0, "rank": 7})))
    else:
        async def on_resp(resp):
            if resp.url.endswith('/api/analyze') and resp.status == 200:
                try:
                    open(SAVE, 'w').write(await resp.text())
                except Exception as e:
                    print('save fail', e)
        page.on('response', on_resp)
    boosts = []
    page.on('request', lambda rq: boosts.append(rq.post_data) if '/boost' in rq.url else None)
    url = os.environ.get('APP_URL')
    await page.goto(url, wait_until='domcontentloaded')
    try:
        await waitfor('quick-play-job-input', 20)
        await page.wait_for_timeout(3500)
        # wordmark
        wm = await ev("""(()=>{const e=document.querySelector('[data-testid="wordmark"]'); if(!e) return null; const r=e.getBoundingClientRect();
          const spans=[...e.querySelectorAll('*')].filter(x=>/TAKES YOUR JOB/i.test(x.textContent)&&x.children.length===0);
          const lh=parseFloat(getComputedStyle(e).lineHeight)||parseFloat(getComputedStyle(e).fontSize)*1.2;
          return {text:e.innerText.replace(/\\n/g,' | '), h:r.height, lh, display:getComputedStyle(e).display, orange: spans.map(s=>getComputedStyle(s).color), visible:r.width>0};})()""")
        log('wordmark', wm)
        log('hscroll_title', await ev("document.documentElement.scrollWidth - innerWidth"))
        await page.fill('[data-testid="quick-play-job-input"]', 'Graphic Designer')
        await page.click('[data-testid="quick-play-start-button"]')
        await page.wait_for_timeout(300)
        log('input_after_submit', await ev("""(()=>{const i=document.querySelector('[data-testid="quick-play-job-input"]'); return {value:i.value, ph:i.placeholder, spinner:!!document.querySelector('[data-testid="quick-play-loading"]')};})()"""))
        ok = await waitfor('initials-screen', 15)
        await page.wait_for_timeout(400)
        log('initials_state', await ev("""(()=>{const s=[0,1,2].map(i=>document.querySelector(`[data-testid="initials-slot-${i}"]`)); return {focus:document.activeElement?.dataset?.testid, vals:s.map(x=>x.value), ph:s.map(x=>x.placeholder)};})()"""))
        await page.keyboard.type('abc', delay=80)
        await page.wait_for_timeout(200)
        log('after_abc', await ev("""(()=>({vals:[0,1,2].map(i=>document.querySelector(`[data-testid="initials-slot-${i}"]`).value), focus:document.activeElement?.dataset?.testid}))()"""))
        await page.keyboard.press('Backspace'); await page.wait_for_timeout(120)
        log('after_bs1', await ev("""(()=>({vals:[0,1,2].map(i=>document.querySelector(`[data-testid="initials-slot-${i}"]`).value), focus:document.activeElement?.dataset?.testid}))()"""))
        await page.keyboard.press('Backspace'); await page.wait_for_timeout(120)
        log('after_bs2_empty', await ev("""(()=>({vals:[0,1,2].map(i=>document.querySelector(`[data-testid="initials-slot-${i}"]`).value), focus:document.activeElement?.dataset?.testid}))()"""))
        if empty_ok:
            await page.keyboard.press('Backspace'); await page.wait_for_timeout(120)
            await page.keyboard.press('Backspace'); await page.wait_for_timeout(120)
            log('after_clear_all', await ev("""(()=>({vals:[0,1,2].map(i=>document.querySelector(`[data-testid="initials-slot-${i}"]`).value), focus:document.activeElement?.dataset?.testid}))()"""))
            await page.click('[data-testid="initials-ok-button"]')
        else:
            await page.click('[data-testid="initials-slot-0"]')
            await page.keyboard.type(typed, delay=80)
            await page.wait_for_timeout(150)
            log('typed_vals', await ev("""[0,1,2].map(i=>document.querySelector(`[data-testid="initials-slot-${i}"]`).value).join('')"""))
            await page.keyboard.press('Enter')
        # scanning
        rounding_scan = False
        saw_scan = False
        for _ in range(240):
            st = await ev("""(()=>({scan:!!document.querySelector('[data-testid="scanning-screen"]'), rev:!!document.querySelector('[data-testid="reveal-screen"]'), t:document.body.innerText}))()""")
            if st['scan']:
                saw_scan = True
                if 'Rounding down' in st['t']:
                    rounding_scan = True
                    log('scan_log_h', await ev("document.querySelector('[data-testid=\"scan-log\"]').getBoundingClientRect().height"))
            if st['rev']:
                break
            await page.wait_for_timeout(500)
        log('scan_seen', saw_scan); log('rounding_in_scanning', rounding_scan)
        if posted:
            log('posted_initials', [x for x in posted[0].split('\r\n') if len(x) == 3 and x.isupper()])
        # reveal
        meet = None; pills = None
        for step in range(40):
            await page.wait_for_timeout(1300)
            if await vis('game-over-block'):
                break
            c = await ev("""(()=>{const e=document.querySelector('[data-testid="dialogue-caption"]'); if(!e) return null; const r=e.getBoundingClientRect(); return {t:e.innerText, top:r.top, frac:r.top/innerHeight};})()""")
            if c and 'eplacement' in c['t'] and meet is None:
                await page.wait_for_timeout(1500)
                meet = c
                pills = await ev("""[...document.querySelectorAll('[data-testid^="tool-pill-"]')].map(e=>{const kids=[...e.children].map(k=>({t:k.innerText, top:Math.round(k.getBoundingClientRect().top), vis:getComputedStyle(k).display!=='none'}));const r=e.getBoundingClientRect(); return {txt:e.innerText.replace(/\\n/g,' | '), kids, l:r.left, r:r.right, t:r.top, b:r.bottom};})""")
                await page.screenshot(path=f'.screenshots/it9_meet_{w}.jpg', quality=40, full_page=False)
            if c and meet is not None and 'eplacement' not in c['t'] and 'caps_after' not in R:
                log('caps_after', c)
            await page.click('[data-testid="dialogue-next-button"]')
        log('meet_caption', meet)
        log('tool_pills', pills)
        await waitfor('game-over-block', 20)
        await page.wait_for_timeout(1500)
        rc = await ev("""(()=>{const n=document.querySelector('[data-testid="days-number"]'); const s=n.nextElementSibling; const a=n.getBoundingClientRect(), b=s.getBoundingClientRect();
            const cap=document.querySelector('[data-testid="result-caption"]'); const card=document.querySelector('[data-testid="game-over-block"]');
            return {days:n.innerText, nb:a.bottom, sb:b.bottom, dn_base: Math.abs(a.bottom-b.bottom), word:s.innerText, cap: cap?cap.innerText:null,
              cardText: card.innerText, disclaimerCount: (card.innerText.match(/Not career advice/g)||[]).length, cardBottom: card.getBoundingClientRect().bottom, cardTop: card.getBoundingClientRect().top, sh: card.scrollHeight, ch: card.clientHeight};})()""")
        log('result_card', rc)
        log('hscroll_result', await ev("document.documentElement.scrollWidth - innerWidth"))
        await page.screenshot(path=f'.screenshots/it9_result_{w}.jpg', quality=40, full_page=False)
        await page.click('[data-testid="press-start-continue-button"]')
        await waitfor('powerup-card-0', 15)
        await page.wait_for_timeout(1500)
        d0 = await ev("document.querySelector('[data-testid=\"hud-days-counter\"]').innerText")
        pu = await ev("""(()=>{const out={}; for(let i=0;i<3;i++){const b=document.querySelector(`[data-testid="powerup-bonus-${i}"]`); const s=document.querySelector(`[data-testid="powerup-step-${i}"]`);
            if(b) out['bonus'+i]=b.innerText; if(s){const cs=getComputedStyle(s); out['step'+i]={t:s.innerText, lines: Math.round(s.getBoundingClientRect().height/parseFloat(cs.lineHeight||20)), clamp:cs.webkitLineClamp, ws:cs.whiteSpace};}}
            const ban=document.querySelector('[data-testid="build-with-ai-banner"]'); if(ban) out.banner_gap = innerHeight - ban.getBoundingClientRect().bottom; return out;})()""")
        log('powerups_static', pu)
        # why popover
        why = await ev("!!document.querySelector('[data-testid=\"powerup-why-0\"]')")
        if why:
            await page.click('[data-testid="powerup-why-0"]', force=True)
            await page.wait_for_timeout(500)
            log('why_pop', await ev("""(()=>{const p=document.querySelector('[data-testid="powerup-why-popover"]'); const c=document.querySelector('[data-testid="powerup-cards"]'); if(!p) return null; return {popTop:p.getBoundingClientRect().top, cardsBottom:c.getBoundingClientRect().bottom, below: p.getBoundingClientRect().top >= c.getBoundingClientRect().bottom - 2, popBottom:p.getBoundingClientRect().bottom, vh:innerHeight};})()"""))
            await page.keyboard.press('Escape'); await page.wait_for_timeout(300)
        await page.click('[data-testid="powerup-card-0"]')
        await page.wait_for_timeout(2500)
        d1 = await ev("document.querySelector('[data-testid=\"hud-days-counter\"]').innerText")
        log('hud_days', [d0, d1])
        log('boost_posts', boosts)
        await page.click('[data-testid="hud-hiscores-button"]')
        await waitfor('result-leaderboard', 5)
        await page.wait_for_timeout(700)
        rows = await ev("""[...document.querySelectorAll('[data-testid^="result-leaderboard-row-"]')].map(e=>e.innerText.replace(/\\n/g,' | '))""")
        log('hiscore_rows', rows)
        await page.screenshot(path=f'.screenshots/it9_hiscores_{w}.jpg', quality=40, full_page=False)
        await page.keyboard.press('Escape')
        await page.wait_for_timeout(800)
        log('body_pe_after_close', await ev("document.body.style.pointerEvents"))
        await page.click('[data-testid="powerups-next-button"]')
        await waitfor('share-my-game-over-button', 10)
        await page.wait_for_timeout(1500)
        card = await ev("""(()=>{const p=document.querySelector('[data-testid="portrait-card-preview"]'); const hs=[...p.querySelectorAll('svg.lucide-heart')]; return {text:p.innerText.replace(/\\n/g,' | '), filled:hs.filter(h=>h.getAttribute('fill')!=='none').length, total:hs.length, preview:/preview\\.emergentagent/i.test(p.innerText)};})()""")
        log('share_card', card)
        offs = await ev("""[...document.querySelectorAll('[aria-hidden="true"]')].map(e=>e.innerText).join(' ')""")
        log('offscreen_cards_have_preview_url', 'emergentagent.com' in offs.lower())
        await page.click('[data-testid="share-my-game-over-button"]')
        await page.wait_for_timeout(1200)
        log('share_sheet_first_click', await vis('share-sheet'))
        log('hscroll_share', await ev("document.documentElement.scrollWidth - innerWidth"))
        await page.screenshot(path=f'.screenshots/it9_share_{w}.jpg', quality=40, full_page=False)
    except Exception as e:
        print('ERROR', repr(e))
        await page.screenshot(path=f'.screenshots/it9_err_{w}.jpg', quality=40, full_page=False)
    return R
