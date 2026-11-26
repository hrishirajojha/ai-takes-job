# Iteration 13: full flow walk (title -> reveal -> result -> power-ups -> share) with caption sampling
import os
exec(open('/app/tests/it13_helpers.py').read(), globals())

GO = "!!document.querySelector('[data-testid=\"game-over-block\"]')"


async def walk(page, w, h, shots='it13'):
    await page.set_viewport_size({"width": w, "height": h})
    L = Log(page)
    data = open('/tmp/analyze_it9.json').read()

    async def fake(route):
        await route.fulfill(status=200, content_type='application/json', body=data)
    await page.route('**/api/analyze', fake)
    await page.goto(APP, wait_until='domcontentloaded')
    await page.wait_for_selector('[data-testid="quick-play-job-input"]', timeout=30000, state='attached')
    await page.mouse.click(12, int(h * 0.3))
    await page.wait_for_timeout(2000)
    await page.fill('[data-testid="quick-play-job-input"]', 'Graphic Designer')
    await page.click('[data-testid="quick-play-start-button"]')
    await page.wait_for_selector('[data-testid="initials-ok-button"]', timeout=30000)
    await page.click('[data-testid="initials-slot-0"]')
    await page.keyboard.type('QAX', delay=50)
    await page.click('[data-testid="initials-ok-button"]')
    await page.wait_for_selector('[data-testid="reveal-screen"]', timeout=90000)
    n0 = len(L.caps)
    shot_done = False
    import time as _t
    end = _t.time() + 150
    while _t.time() < end:
        if await L.sample(1.0, step=100, stop=GO):
            break
        last = L.caps[-1] if L.caps else None
        if not shot_done and last and last['txt'] and 'days. Bye' in last['txt']:
            await page.screenshot(path=f'.screenshots/{shots}_bye_{w}.jpg', quality=40, full_page=False); shot_done = True
    print("REVEAL:"); n = L.dump(n0)
    await L.sample(14, step=150)
    await page.screenshot(path=f'.screenshots/{shots}_result_{w}.jpg', quality=40, full_page=False)
    print("RESULT:"); n = L.dump(n)
    await page.click('[data-testid="press-start-continue-button"]')
    await page.wait_for_selector('[data-testid="powerup-card-0"]', timeout=30000)
    await L.sample(6)
    print("POWERUPS intro:"); n = L.dump(n)
    for i in range(3):
        await page.click(f'[data-testid="powerup-card-{i}"]')
        await L.sample(22 if i == 2 else 6)
        print(f"EQUIP {i}:"); n = L.dump(n)
    await page.screenshot(path=f'.screenshots/{shots}_powerups_{w}.jpg', quality=40, full_page=False)
    await page.click('[data-testid="hud-hiscores-button"]')
    await L.sample(5)
    print("HISCORES:"); n = L.dump(n)
    await page.keyboard.press('Escape')
    await page.wait_for_timeout(800)
    await page.click('[data-testid="powerups-next-button"]')
    await page.wait_for_selector('[data-testid="share-my-game-over-button"]', timeout=30000)
    await L.sample(5)
    print("SHARE intro:"); n = L.dump(n)
    await page.screenshot(path=f'.screenshots/{shots}_shareintro_{w}.jpg', quality=40, full_page=False)
    await page.click('[data-testid="share-my-game-over-button"]')
    await page.wait_for_selector('[data-testid="share-download-button"]', timeout=15000)
    await page.wait_for_timeout(600)
    await page.click('[data-testid="share-download-button"]')
    await L.sample(7)
    print("SHARED:"); n = L.dump(n)
    await page.screenshot(path=f'.screenshots/{shots}_share_{w}.jpg', quality=40, full_page=False)
    print("ERRORS", L.errs)
    print("voice reqs", len(L.voice))
    return L
