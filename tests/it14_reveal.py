# Iteration 14: clock-in -> mocked analyze -> reveal caption/critter sequence -> result -> power-ups -> share
# Run via browser_automation (page provided). Mock: /tmp/analyze_it9.json (2 tools, no 'intro' -> fallback templates)
import time
APP = "https://ai-takes-job--5zm8tzlw.preview.emergentagent.com"
REC = """window.__ev=[];const P=performance;setInterval(()=>{const c=document.querySelector('.bubble[data-testid]');const pills=[...document.querySelectorAll('[data-testid^=tool-pill-]')].map(p=>p.style.opacity==='1'?1:0).join('');if(!c)return;const t=c.querySelector('.cap-text').getAttribute('aria-label');const who=c.querySelector('.who').innerText;const k=[...c.querySelectorAll('.kw')];const on=k.filter(x=>x.classList.contains('kw-on')).length;const L=window.__ev[window.__ev.length-1];if(!L||L.t!==t){window.__ev.push({id:c.dataset.testid,who,t,n:k.length,first:on,pills,at:Math.round(P.now())})}else{L.pills2=pills}},40)"""


async def run(page, w=1440, h=900):
    await page.set_viewport_size({"width": w, "height": h})
    errs = []
    page.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:200]))
    data = open('/tmp/analyze_it9.json').read()

    async def fake(route):
        await route.fulfill(status=200, content_type='application/json', body=data)
    await page.route('**/api/analyze', fake)
    await page.goto(APP, wait_until='domcontentloaded')
    await page.wait_for_selector('[data-testid="clock-in-button"]', timeout=30000)
    await page.evaluate(REC)
    await page.click('[data-testid="clock-in-button"]')
    await page.wait_for_selector('[data-testid="quick-play-job-input"]', state='visible', timeout=20000)
    await page.wait_for_timeout(3000)
    await page.fill('[data-testid="quick-play-job-input"]', 'Graphic Designer')
    await page.click('[data-testid="quick-play-start-button"]')
    await page.wait_for_selector('[data-testid="initials-ok-button"]', timeout=30000)
    await page.click('[data-testid="initials-slot-0"]')
    await page.keyboard.type('QAX', delay=50)
    await page.click('[data-testid="initials-ok-button"]')
    await page.wait_for_selector('[data-testid="reveal-screen"]', timeout=120000)
    n0 = len(await page.evaluate("window.__ev"))
    shot = False
    end = time.time() + 240
    while time.time() < end:
        if await page.locator('[data-testid="game-over-block"]').count():
            break
        evs = await page.evaluate("window.__ev")
        if not shot and evs and 'Beautiful' in (evs[-1]['t'] or ''):
            await page.screenshot(path=f'.screenshots/it14_intro2_{w}.jpg', quality=40, full_page=False); shot = True
        await page.wait_for_timeout(500)
    evs = await page.evaluate("window.__ev")
    print("REVEAL SEQUENCE:")
    for e in evs[n0:]:
        print("  ", e)
    await page.wait_for_timeout(3000)
    await page.screenshot(path=f'.screenshots/it14_result_{w}.jpg', quality=40, full_page=False)
    await page.click('[data-testid="press-start-continue-button"]')
    await page.wait_for_selector('[data-testid="powerup-card-0"]', timeout=30000)
    for i in range(3):
        await page.click(f'[data-testid="powerup-card-{i}"]')
        await page.wait_for_timeout(5000)
    await page.screenshot(path=f'.screenshots/it14_powerups_{w}.jpg', quality=40, full_page=False)
    await page.click('[data-testid="powerups-next-button"]')
    await page.wait_for_selector('[data-testid="share-my-game-over-button"]', timeout=30000)
    await page.click('[data-testid="share-my-game-over-button"]')
    await page.wait_for_selector('[data-testid="share-download-button"]', timeout=15000)
    await page.wait_for_timeout(800)
    await page.screenshot(path=f'.screenshots/it14_share_{w}.jpg', quality=40, full_page=False)
    print("ERRORS", errs)
