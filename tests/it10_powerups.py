# Iteration 10: power-up card layout (stacked on phones / 3 cols desktop), equip, share critter render
import os, json
page = None


async def ev(js):
    return await page.evaluate(js)


async def to_powerups(p, w, h):
    global page
    page = p
    await page.set_viewport_size({"width": w, "height": h})
    data = open('/tmp/analyze_it9.json').read()

    async def fake(route):
        await route.fulfill(status=200, content_type='application/json', body=data)
    await page.route('**/api/analyze', fake)
    await page.route('**/api/scores/*/boost', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps({"days": 734, "rank": 8})))
    await page.goto(os.environ['APP_URL'], wait_until='domcontentloaded')
    await page.wait_for_selector('[data-testid="quick-play-job-input"]', timeout=30000)
    await page.wait_for_timeout(1500)
    await page.fill('[data-testid="quick-play-job-input"]', 'Graphic Designer')
    await page.click('[data-testid="quick-play-start-button"]')
    await page.wait_for_selector('[data-testid="initials-ok-button"]', timeout=15000)
    await page.click('[data-testid="initials-slot-0"]')
    await page.keyboard.type('QAX', delay=50)
    await page.click('[data-testid="initials-ok-button"]')
    await page.wait_for_selector('[data-testid="dialogue-skip-button"]', timeout=90000)
    await page.click('[data-testid="dialogue-skip-button"]')
    await page.wait_for_selector('[data-testid="press-start-continue-button"]', timeout=20000)
    await page.wait_for_timeout(800)
    await page.click('[data-testid="press-start-continue-button"]')
    await page.wait_for_selector('[data-testid="powerup-card-0"]', timeout=20000)
    await page.wait_for_timeout(1800)


async def layout(w, h):
    r = await ev("""(()=>{const R=s=>{const e=document.querySelector(`[data-testid="${s}"]`); if(!e) return null; const b=e.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)];};
      return {cards:[0,1,2].map(i=>R('powerup-card-'+i)), names:[0,1,2].map(i=>{const e=document.querySelector(`[data-testid="powerup-skill-${i}"]`); return e? [e.innerText, Math.round(e.getBoundingClientRect().height), e.scrollHeight>e.clientHeight+1]:null}),
      banner:R('build-with-ai-banner'), next:R('powerups-next-button'), caption:R('powerup-caption'), scroll:[document.documentElement.scrollHeight-innerHeight, document.documentElement.scrollWidth-innerWidth],
      dots: document.querySelectorAll('[data-testid^="powerup-dot"]').length, tapHints:[0,1,2].map(i=>{const e=document.querySelector(`[data-testid="powerup-tap-hint-${i}"]`); return e? getComputedStyle(e).display:null})};})()""")
    c = r['cards']
    xs = [x[0] for x in c]; ys = [x[1] for x in c]
    stacked = len(set(xs)) == 1 and ys[0] < ys[1] < ys[2]
    cols = len(set(ys)) == 1 and xs[0] < xs[1] < xs[2]
    fully = all(x[0] >= 0 and x[1] >= 0 and x[0] + x[2] <= w and x[1] + x[3] <= h for x in c)
    b = r['banner']
    print(f'[{w}x{h}] stacked={stacked} 3cols={cols} fully_visible={fully} banner_visible={bool(b) and b[1] + b[3] <= h and b[3] > 0}')
    print('   ', json.dumps(r))
    return stacked, cols, fully


async def equip(i=0):
    before = await page.get_attribute(f'[data-testid="powerup-card-{i}"]', 'aria-pressed')
    await page.click(f'[data-testid="powerup-card-{i}"]')
    await page.wait_for_timeout(1200)
    after = await page.get_attribute(f'[data-testid="powerup-card-{i}"]', 'aria-pressed')
    eq = await page.locator(f'[data-testid="powerup-equipped-{i}"]').count()
    hud = await page.text_content('[data-testid="powerups-hud-days"]')
    print(f'   equip card {i}: {before} -> {after}, equipped-check={eq}, hud={hud}')
    return after == 'true'


async def share():
    await page.click('[data-testid="powerups-next-button"]')
    await page.wait_for_selector('[data-testid="portrait-card-preview"]', timeout=20000)
    await page.wait_for_timeout(2000)
    imgs = await ev("""[...document.querySelectorAll('[data-testid="portrait-card-preview"] img')].map(i=>[i.src.slice(0,22), i.naturalWidth, i.naturalHeight, Math.round(i.getBoundingClientRect().width)])""")
    print('   portrait preview imgs', imgs)
    return imgs
