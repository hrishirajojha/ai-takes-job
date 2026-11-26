# Iteration 11: result card layout/fit at multiple viewports, caption position, headline, acronym casing
import os, json
page = None

MEASURE = """(()=>{const R=s=>{const e=document.querySelector(`[data-testid="${s}"]`); if(!e) return null; const b=e.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)];};
 const card=document.querySelector('[data-testid="game-over-block"]');
 const btn=s=>{const e=document.querySelector(`[data-testid="${s}"]`); const b=e.getBoundingClientRect(); const cs=getComputedStyle(e); return {box:[Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)], sw:e.scrollWidth, cw:e.clientWidth, fs:cs.fontSize, ls:cs.letterSpacing, txt:e.innerText};};
 const cap=document.querySelector('[data-testid="result-caption"]'); const hud=document.querySelector('[data-testid="reveal-hud"]');
 const dn=R('days-number'); const daysLbl=document.querySelector('[data-testid="days-block"] span:nth-child(2)');
 return {vw:innerWidth, vh:innerHeight, card:R('game-over-block'), sh:card.scrollHeight, ch:card.clientHeight,
  btns:['press-start-continue-button','scan-my-resume-button','watch-again-button'].map(btn),
  disc:R('entertainment-disclaimer'), discLines: Math.round(document.querySelector('[data-testid="entertainment-disclaimer"]').getBoundingClientRect().height/ parseFloat(getComputedStyle(document.querySelector('[data-testid="entertainment-disclaimer"]')).lineHeight)),
  discFs:getComputedStyle(document.querySelector('[data-testid="entertainment-disclaimer"]')).fontSize,
  cap:R('result-caption'), capTxt:cap&&cap.innerText, capOverflow: cap&&cap.scrollWidth>cap.clientWidth+1, hud:R('reveal-hud'),
  daysNum:dn, daysNumFs:getComputedStyle(document.querySelector('[data-testid="days-number"]')).fontSize, daysLbl: daysLbl&&[daysLbl.innerText, Math.round(daysLbl.getBoundingClientRect().top)],
  daysBlock:R('days-block'), headline:document.querySelector('[data-testid="tool-headline"]').innerText, headlineBox:R('tool-headline'),
  jobLine:document.querySelector('[data-testid="result-job-title"]').innerText, jobFs:getComputedStyle(document.querySelector('[data-testid="result-job-title"]')).fontSize,
  hudPlayer: (document.querySelector('[data-testid="reveal-hud-player"]')||{}).innerText||null,
  quickTag: !!document.querySelector('[data-testid="game-over-block"] [data-testid="quick-tag"]') , cardTxtAlign:getComputedStyle(document.querySelector('[data-testid="tool-headline"]')).textAlign,
  scroll:[document.documentElement.scrollWidth-innerWidth, document.documentElement.scrollHeight-innerHeight]};})()"""


async def to_result(p, w, h, mock='/tmp/analyze_it9.json', job='Graphic Designer', skip=True):
    global page
    page = p
    await page.set_viewport_size({"width": w, "height": h})
    data = open(mock).read()

    async def fake(route):
        await route.fulfill(status=200, content_type='application/json', body=data)
    await page.route('**/api/analyze', fake)
    await page.goto(os.environ['APP_URL'], wait_until='domcontentloaded')
    await page.wait_for_selector('[data-testid="quick-play-job-input"]', timeout=30000, state='attached')
    await page.wait_for_timeout(1500)
    await page.fill('[data-testid="quick-play-job-input"]', job)
    await page.click('[data-testid="quick-play-start-button"]')
    await page.wait_for_selector('[data-testid="initials-ok-button"]', timeout=15000)
    await page.click('[data-testid="initials-slot-0"]')
    await page.keyboard.type('QAX', delay=50)
    await page.click('[data-testid="initials-ok-button"]')
    if skip:
        await page.wait_for_selector('[data-testid="dialogue-skip-button"]', timeout=90000)
        await page.click('[data-testid="dialogue-skip-button"]')
    await page.wait_for_selector('[data-testid="press-start-continue-button"]', timeout=90000)
    await page.wait_for_timeout(2500)


async def measure(tag):
    r = await page.evaluate(MEASURE)
    w, h = r['vw'], r['vh']
    c = r['card']
    fits = r['sh'] <= r['ch']
    inside = lambda b: b[0] >= 0 and b[1] >= 0 and b[0] + b[2] <= w and b[1] + b[3] <= h
    btn_in = all(inside(b['box']) for b in r['btns'])
    trunc = [b['txt'] for b in r['btns'] if b['sw'] > b['cw'] + 1]
    b0, b1, b2 = [b['box'] for b in r['btns']]
    stacked3 = b0[1] < b1[1] < b2[1]
    row2 = b1[1] == b2[1] and abs(b1[2] - b2[2]) <= 1
    cap_gap = r['cap'][1] - (r['hud'][1] + r['hud'][3]) if r['cap'] and r['hud'] else None
    cap_center = (r['cap'][0] + r['cap'][2] / 2 - w / 2) if r['cap'] else None
    print(f"[{tag} {w}x{h}] card={c} sh/ch={r['sh']}/{r['ch']} fits={fits} cardH%={round(c[3]/h*100,1)} bottomGap={h-c[1]-c[3]} sideL={c[0]} sideR={w-c[0]-c[2]}")
    print(f"   buttons_in_view={btn_in} truncated={trunc} stacked3={stacked3} row2_equal={row2} btns={[(b['txt'].strip(), b['box'], b['fs'], b['ls']) for b in r['btns']]}")
    print(f"   disc={r['disc']} in_view={inside(r['disc'])} lines={r['discLines']} fs={r['discFs']}")
    print(f"   caption={r['capTxt']!r} box={r['cap']} gap_below_hud={cap_gap} centre_offset={cap_center} overflow={r['capOverflow']}")
    print(f"   daysNum={r['daysNum']} fs={r['daysNumFs']} daysLbl={r['daysLbl']} daysBlock={r['daysBlock']} headlineBox={r['headlineBox']} align={r['cardTxtAlign']}")
    print(f"   headline={r['headline']!r} job={r['jobLine']!r} jobFs={r['jobFs']} hudPlayer={r['hudPlayer']!r} pageScroll={r['scroll']}")
    return r
