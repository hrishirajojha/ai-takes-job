# Iteration 9: reveal caption sampling (no clicks, auto-advance) + tool pill layout
import json, os
page = None


async def ev(js):
    return await page.evaluate(js)


async def run(p, w, h):
    global page
    page = p
    await page.set_viewport_size({"width": w, "height": h})
    data = open('/tmp/analyze_it9.json').read()

    async def fake(route):
        await page.wait_for_timeout(1500)
        await route.fulfill(status=200, content_type='application/json', body=data)
    await page.route('**/api/analyze', fake)
    await page.goto(os.environ['APP_URL'], wait_until='domcontentloaded')
    await page.wait_for_selector('[data-testid="quick-play-job-input"]', timeout=30000, state='attached')
    await page.wait_for_timeout(3500)
    print('wordmark', await ev("""(()=>{const e=document.querySelector('[data-testid="wordmark"]'); const r=e.getBoundingClientRect(); return {h:r.height, w:r.width, right:r.right, disp:getComputedStyle(e).display, txt:e.innerText.replace(/\\n/g,' | '), fs:getComputedStyle(e).fontSize};})()"""))
    await page.screenshot(path=f'.screenshots/it9r_title_{w}.jpg', quality=40, full_page=False)
    await page.fill('[data-testid="quick-play-job-input"]', 'Graphic Designer')
    await page.click('[data-testid="quick-play-start-button"]')
    await page.wait_for_selector('[data-testid="initials-ok-button"]', timeout=15000)
    await page.wait_for_timeout(500)
    await page.click('[data-testid="initials-slot-0"]')
    await page.keyboard.type('thr', delay=60)
    await page.keyboard.press('Enter')
    await page.wait_for_selector('[data-testid="reveal-screen"]', timeout=60000)
    caps = []; pills = None; shot = False
    for i in range(160):
        if await ev("!!document.querySelector('[data-testid=\"game-over-block\"]')"):
            break
        c = await ev("""(()=>{const e=document.querySelector('[data-testid="dialogue-caption"]'); if(!e) return null; const r=e.getBoundingClientRect(); return [e.innerText.replace(/\\n/g,' / '), +(r.top/innerHeight).toFixed(2)];})()""")
        if c and (not caps or caps[-1][0] != c[0]):
            caps.append(c)
        if c and 'Meet your' in c[0]:
            pp = await ev("""[...document.querySelectorAll('[data-testid^="tool-pill-"]')].map(e=>{const r=e.getBoundingClientRect(); const lines=[...e.children].filter(k=>getComputedStyle(k).display!=='none').map(k=>({t:k.innerText.replace(/\\n/g,'/'), top:Math.round(k.getBoundingClientRect().top)})); return {lines, box:[Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)], op:getComputedStyle(e).opacity};})""")
            if pp:
                pills = pp
                if not shot and i % 3 == 0:
                    shot = True
        if pills and not shot:
            pass
        await page.wait_for_timeout(250)
        if pills and shot == True:
            await page.screenshot(path=f'.screenshots/it9r_meet_{w}.jpg', quality=40, full_page=False)
            shot = 'done'
    for c in caps:
        print('cap', c)
    print('pills', json.dumps(pills))
    await page.wait_for_selector('[data-testid="game-over-block"]', timeout=60000)
    await page.wait_for_timeout(1500)
    print('result', await ev("""(()=>{const c=document.querySelector('[data-testid="game-over-block"]'); const cap=document.querySelector('[data-testid="result-caption"]'); const r=c.getBoundingClientRect(); return {top:r.top, bottom:r.bottom, sh:c.scrollHeight, ch:c.clientHeight, cap: cap&&[cap.innerText, cap.getBoundingClientRect().bottom], hs:[document.documentElement.scrollWidth-innerWidth, document.documentElement.scrollHeight-innerHeight]};})()"""))
    await page.screenshot(path=f'.screenshots/it9r_result_{w}.jpg', quality=40, full_page=False)
