# Iteration 9 extra checks (mocked analyze): initials focus timing + empty->YOU, reveal captions/pills, baseline, why popover, hiscores
import json, os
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


async def run(p, w, h):
    global page
    page = p
    await page.set_viewport_size({"width": w, "height": h})
    data = open('/tmp/analyze_it9.json').read()
    posted = []

    async def fake(route):
        posted.append(route.request.post_data or '')
        await page.wait_for_timeout(2500)
        await route.fulfill(status=200, content_type='application/json', body=data)
    await page.route('**/api/analyze', fake)
    await page.route('**/api/scores/*/boost', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps({"days": 734, "rank": 8})))
    await page.goto(os.environ['APP_URL'], wait_until='domcontentloaded')
    await waitfor('quick-play-job-input', 20)
    await page.wait_for_timeout(3500)
    print('wordmark', await ev("""(()=>{const e=document.querySelector('[data-testid="wordmark"]'); const r=e.getBoundingClientRect(); return {h:r.height, w:r.width, vis:getComputedStyle(e).display, txt:e.innerText.replace(/\\n/g,' | ')};})()"""))
    print('hscroll', await ev("[document.documentElement.scrollWidth-innerWidth, document.documentElement.scrollHeight-innerHeight]"))
    await page.fill('[data-testid="quick-play-job-input"]', 'Graphic Designer')
    await page.click('[data-testid="quick-play-start-button"]')
    await waitfor('initials-screen', 15)
    for t in range(8):
        print('focus@', t * 150, await ev("[document.activeElement?.tagName, document.activeElement?.dataset?.testid, document.hasFocus()]"))
        await page.wait_for_timeout(150)
    await page.keyboard.type('ab', delay=80)
    await page.wait_for_timeout(150)
    print('typed_ab_without_click', await ev("""[0,1,2].map(i=>document.querySelector(`[data-testid="initials-slot-${i}"]`).value)"""), await ev("document.activeElement?.dataset?.testid"))
    for _ in range(4):
        await page.keyboard.press('Backspace'); await page.wait_for_timeout(100)
    print('after_bs', await ev("""[0,1,2].map(i=>document.querySelector(`[data-testid="initials-slot-${i}"]`).value)"""), await ev("document.activeElement?.dataset?.testid"))
    await page.screenshot(path=f'.screenshots/it9x_initials_{w}.jpg', quality=40, full_page=False)
    await page.click('[data-testid="initials-ok-button"]')
    caps = []
    pills = None
    for _ in range(200):
        if await vis('reveal-screen'):
            break
        await page.wait_for_timeout(300)
    print('posted initials field:', [s for s in posted[0].split('\r\n') if s.strip() in ('YOU',)] if posted else None)
    for step in range(60):
        await page.wait_for_timeout(700)
        if await vis('game-over-block'):
            break
        c = await ev("""(()=>{const e=document.querySelector('[data-testid="dialogue-caption"]'); if(!e) return null; const r=e.getBoundingClientRect(); return [e.innerText.replace(/\\n/g,' / '), +(r.top/innerHeight).toFixed(2), Math.round(r.bottom)];})()""")
        if c and (not caps or caps[-1][0] != c[0]):
            caps.append(c)
        if c and 'Meet your' in c[0] and pills is None:
            await page.wait_for_timeout(2200)
            pills = await ev("""[...document.querySelectorAll('[data-testid^="tool-pill-"]')].map(e=>{const r=e.getBoundingClientRect(); const lines=[...e.children].filter(k=>getComputedStyle(k).display!=='none').map(k=>({t:k.innerText.replace(/\\n/g,'/'), top:Math.round(k.getBoundingClientRect().top), h:Math.round(k.getBoundingClientRect().height)})); return {lines, box:[Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)]};})""")
            print('caption_at_meet', await ev("""(()=>{const e=document.querySelector('[data-testid="dialogue-caption"]'); const r=e.getBoundingClientRect(); return [r.top/innerHeight, r.bottom];})()"""))
            await page.screenshot(path=f'.screenshots/it9x_meet_{w}.jpg', quality=40, full_page=False)
            continue
        if step % 2 == 1:
            await page.click('[data-testid="dialogue-next-button"]')
    for c in caps:
        print('cap', c)
    print('pills', json.dumps(pills))
    await waitfor('game-over-block', 20)
    await page.wait_for_timeout(1500)
    print('baseline', await ev("""(()=>{const n=document.querySelector('[data-testid="days-number"]'); const s=n.nextElementSibling;
        const m=(el)=>{const z=document.createElement('span'); z.style.cssText='display:inline-block;width:0;height:0;'; el.appendChild(z); const y=z.getBoundingClientRect().top; z.remove(); return y;};
        return {numBase:m(n), daysBase:m(s), nb:n.getBoundingClientRect().bottom, sb:s.getBoundingClientRect().bottom, parentAlign:getComputedStyle(n.parentElement).alignItems, parentDisp:getComputedStyle(n.parentElement).display};})()"""))
    card = await ev("""(()=>{const c=document.querySelector('[data-testid="game-over-block"]'); return {top:c.getBoundingClientRect().top, bottom:c.getBoundingClientRect().bottom, sh:c.scrollHeight, ch:c.clientHeight, vh:innerHeight, disc:(c.innerText.match(/Not career advice/g)||[]).length, bg:getComputedStyle(c).backgroundColor};})()""")
    print('card', card)
    cap = await ev("""(()=>{const e=document.querySelector('[data-testid="result-caption"]'); if(!e) return null; const r=e.getBoundingClientRect(); return [e.innerText, r.top, r.bottom];})()""")
    print('result_caption', cap)
    print('hscroll_result', await ev("[document.documentElement.scrollWidth-innerWidth, document.documentElement.scrollHeight-innerHeight]"))
    await page.screenshot(path=f'.screenshots/it9x_result_{w}.jpg', quality=40, full_page=False)
    await page.click('[data-testid="press-start-continue-button"]')
    await waitfor('powerup-card-0', 15)
    await page.wait_for_timeout(1500)
    await page.hover('[data-testid="powerup-card-1"]')
    await page.wait_for_timeout(600)
    print('why', await ev("""(()=>{const p=document.querySelector('[data-testid="powerup-why-popover"]'); const c=document.querySelector('[data-testid="powerup-cards"]'); if(!p) return null; const a=p.getBoundingClientRect(), b=c.getBoundingClientRect(); return {popTop:a.top, popBottom:a.bottom, cardsBottom:b.bottom, vh:innerHeight, ban: document.querySelector('[data-testid="build-with-ai-banner"]')?.getBoundingClientRect().top};})()"""))
    await page.screenshot(path=f'.screenshots/it9x_why_{w}.jpg', quality=40, full_page=False)
    print('pu', await ev("""(()=>{const o={}; for(let i=0;i<3;i++){const b=document.querySelector(`[data-testid="powerup-bonus-${i}"]`); const s=document.querySelector(`[data-testid="powerup-step-${i}"]`); o[i]=[b&&b.innerText, s&&Math.round(s.getBoundingClientRect().height), s&&getComputedStyle(s).lineHeight];} const ban=document.querySelector('[data-testid="build-with-ai-banner"]'); o.banner_gap= ban? innerHeight-ban.getBoundingClientRect().bottom : null; o.hs=[document.documentElement.scrollWidth-innerWidth, document.documentElement.scrollHeight-innerHeight]; return o;})()"""))
    await page.mouse.move(5, 5)
    await page.click('[data-testid="powerup-card-0"]')
    await page.wait_for_timeout(3000)
    print('hud', await ev("document.querySelector('[data-testid=\"hud-days-counter\"]').innerText"))
    await page.click('[data-testid="hud-hiscores-button"]')
    await waitfor('result-leaderboard', 5)
    await page.wait_for_timeout(600)
    print('rows', await ev("""[...document.querySelectorAll('[data-testid^="result-leaderboard-row-"]')].map(e=>e.innerText.replace(/\\n/g,' | '))"""))
    await page.screenshot(path=f'.screenshots/it9x_hs_{w}.jpg', quality=40, full_page=False)
    await page.keyboard.press('Escape'); await page.wait_for_timeout(700)
    await page.click('[data-testid="powerups-next-button"]')
    await waitfor('share-my-game-over-button', 10)
    await page.wait_for_timeout(1200)
    print('share_hs', await ev("[document.documentElement.scrollWidth-innerWidth, document.documentElement.scrollHeight-innerHeight]"))
    await page.click('[data-testid="share-my-game-over-button"]')
    await page.wait_for_timeout(1200)
    print('share_sheet', await vis('share-sheet'))
    await page.screenshot(path=f'.screenshots/it9x_share_{w}.jpg', quality=40, full_page=False)
