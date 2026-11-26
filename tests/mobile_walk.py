# Mobile walk-through of every screen (iteration 8). Paste into browser_automation with VW/VH set.
import json, asyncio
VW, VH = 390, 844
page = None
DATA = open("/tmp/analyze_it8.json").read()
BASE = "https://ai-takes-job--5zm8tzlw.preview.emergentagent.com"

async def route_analyze(route):
    await asyncio.sleep(3)
    await route.fulfill(status=200, content_type='application/json', body=DATA)

METRICS = r"""(tid) => {
  const root = document.querySelector(`[data-testid="${tid}"]`);
  const W = innerWidth, H = innerHeight, de = document.documentElement;
  const out = {tid, found: !!root, sh: de.scrollHeight, sw: de.scrollWidth, ih: H, iw: W, cut: [], small: [], fontAud: [], wrap: [], body: []};
  if (!root) return out;
  const vis = (el) => { const r = el.getBoundingClientRect(); if (r.right < -100) return false; const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0'; };
  const name = (el) => el.dataset.testid || el.getAttribute('aria-label') || (el.textContent||'').trim().slice(0,30) || el.tagName;
  root.querySelectorAll('button, a, input').forEach((el) => {
    if (!vis(el) || el.type === 'file' || el.closest('.sr-only')) return;
    const r = el.getBoundingClientRect();
    if (r.left < -0.5 || r.top < -0.5 || r.right > W + 0.5 || r.bottom > H + 0.5) out.cut.push(`${name(el)} [${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}]`);
    if (r.height < 47.5) out.small.push(`${name(el)} h=${Math.round(r.height)}`);
    if (el.tagName !== 'INPUT' && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)) out.wrap.push(`${name(el)} sw=${el.scrollWidth}/${el.clientWidth} shh=${el.scrollHeight}/${el.clientHeight}`);
  });
  const all = [root, ...root.querySelectorAll('*')];
  all.forEach((el) => {
    if (!vis(el) || el.closest('.sr-only')) return;
    const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!hasText) return;
    const cs = getComputedStyle(el); const fs = parseFloat(cs.fontSize);
    if (cs.fontFamily.includes('Audiowide')) { if (fs < 13) out.fontAud.push(`${name(el)} ${fs}`); }
    else if (fs < 14) out.body.push(`${(el.textContent||'').trim().slice(0,30)} ${fs}`);
  });
  return out;
}"""

async def m(tid):
    r = await page.evaluate(METRICS, tid)
    ok_scroll = r['sh'] == r['ih'] and r['sw'] == r['iw']
    print(f"[{VW}x{VH}] {tid}: found={r['found']} scroll {r['sh']}/{r['ih']} {r['sw']}/{r['iw']} -> {'OK' if ok_scroll else 'FAIL'}")
    for k in ['cut', 'small', 'wrap', 'fontAud', 'body']:
        if r[k]: print(f"   {k}: {r[k]}")
    return r

async def waitfor(sel, t=60):
    for _ in range(t * 4):
        if await page.evaluate(f"!!document.querySelector('{sel}')"): return True
        await page.wait_for_timeout(250)
    return False

async def click(tid):
    return await page.evaluate(f"(()=>{{const e=document.querySelector('[data-testid=\"{tid}\"]'); if(!e) return false; e.click(); return true;}})()")

async def rect(tid):
    return await page.evaluate(f"(()=>{{const e=document.querySelector('[data-testid=\"{tid}\"]'); if(!e) return null; const r=e.getBoundingClientRect(); return {{l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height}};}})()")

async def cap():
    return await page.evaluate("(()=>{const e=document.querySelector('[data-testid=\"dialogue-caption-text\"]');return e?e.textContent:null})()")


async def run(p, w, h):
    global page, VW, VH
    page, VW, VH = p, w, h
    try:
        await page.set_viewport_size({"width": VW, "height": VH})
        await page.route('**/api/analyze', route_analyze)
        await page.add_init_script("""
          window.__shared = []; window.__dl = [];
          const oc = HTMLAnchorElement.prototype.click;
          HTMLAnchorElement.prototype.click = function(){ if (this.download) { const img = new Image(); const n=this.download; img.onload=()=>window.__dl.push(n+':'+img.width+'x'+img.height); img.src=this.href; return; } return oc.call(this); };
        """)
        await page.goto(BASE, wait_until='commit')
        await waitfor('[data-testid="title-screen"]')
        await page.wait_for_timeout(4500)
        await m('title-screen')
        info = await page.evaluate("""(()=>{const d=document.querySelector('[data-testid=resume-coin-slot-dropzone]');const f=document.querySelector('[data-testid=resume-file-input]');const s=document.querySelector('[data-testid=sound-toggle-button]');const i=document.querySelector('[data-testid=quick-play-job-input]').getBoundingClientRect();
          const c=document.querySelector('canvas'); const cs=c?getComputedStyle(c):null;
          return {drop:d.textContent.trim(), accept:f.accept, pressed:s.getAttribute('aria-pressed'), inputBottom:i.bottom, inputTop:i.top, canvasTouch:cs&&cs.touchAction, canvasOver:cs&&cs.overscrollBehavior, canvasTid:c&&c.closest('[data-testid]')&&c.closest('[data-testid]').dataset.testid}})()""")
        print("TITLE info", info)
        try:
            async with page.expect_file_chooser(timeout=4000) as fc:
                await page.click('[data-testid="resume-coin-slot-dropzone"]', force=True, timeout=4000)
            print("TITLE file chooser opened:", (await fc.value) is not None)
        except Exception as e:
            print("TITLE file chooser FAIL", e)
        await page.fill('[data-testid="quick-play-job-input"]', 'Graphic Designer')
        await click('quick-play-start-button')
        await waitfor('[data-testid="initials-screen"]', 20)
        await page.wait_for_timeout(1200)
        await m('initials-screen')
        ini = await page.evaluate("""(()=>{const g=(t)=>document.querySelector(`[data-testid=${t}]`);const res={};for(let i=0;i<3;i++){res['up'+i]=g('initials-up-'+i).getBoundingClientRect().height;res['dn'+i]=g('initials-down-'+i).getBoundingClientRect().height;res['top'+i]=Math.round(g('initials-slot-'+i).getBoundingClientRect().top)}return res})()""")
        before = await page.evaluate("[0,1,2].map(i=>document.querySelector(`[data-testid=initials-slot-${i}]`).value).join('')")
        for i in range(3): await click(f'initials-up-{i}')
        await page.wait_for_timeout(200)
        mid = await page.evaluate("[0,1,2].map(i=>document.querySelector(`[data-testid=initials-slot-${i}]`).value).join('')")
        for i in range(3): await click(f'initials-down-{i}')
        await page.wait_for_timeout(200)
        after = await page.evaluate("[0,1,2].map(i=>document.querySelector(`[data-testid=initials-slot-${i}]`).value).join('')")
        print("INITIALS", ini, before, '->', mid, '->', after)
        await click('initials-ok-button')
        if await waitfor('[data-testid="scanning-screen"]', 10):
            await page.wait_for_timeout(600)
            await m('scanning-screen')
        else:
            print("SCANNING screen not seen")
        await waitfor('[data-testid="dialogue-caption"]', 60)
        await page.wait_for_timeout(1500)
        await m('reveal-screen')
        for t in ['dialogue-skip-button', 'dialogue-next-button']:
            print("REVEAL", t, await rect(t))
        cs = await page.evaluate("(()=>{const e=document.querySelector('[data-testid=dialogue-caption]');const t=document.querySelector('[data-testid=dialogue-caption-text]');const w=e.parentElement.getBoundingClientRect();return {fs:getComputedStyle(e).fontSize,w:w.width,lines:Math.round(t.getBoundingClientRect().height/parseFloat(getComputedStyle(e).lineHeight))}})()")
        print("REVEAL caption", cs)
        c0 = await cap()
        cv = await rect('desk-scene-canvas')
        print("canvas rect", cv)
        await page.mouse.click(VW * 0.3 if VW > VH else VW / 2, VH * 0.45)
        await page.wait_for_timeout(900)
        c1 = await cap()
        print("REVEAL canvas tap advances:", c0 != c1, '|', c0, '=>', c1)
        for _ in range(8):
            c = await cap()
            if c and 'Meet your replacement' in c: break
            await click('dialogue-next-button'); await page.wait_for_timeout(1200)
        await page.wait_for_timeout(2500)
        meet = await page.evaluate("""(()=>{const e=document.querySelector('[data-testid=dialogue-caption]');const r=e.getBoundingClientRect();const pills=[...document.querySelectorAll('[data-testid^=tool-pill-]')].map(p=>{const ee=p.querySelector('.eats');const pr=p.getBoundingClientRect();return {t:p.querySelector('b').textContent, eatsVisible: ee? getComputedStyle(ee).display!=='none':false, op:p.style.opacity, fs:getComputedStyle(p).fontSize, box:[Math.round(pr.left),Math.round(pr.top),Math.round(pr.right),Math.round(pr.bottom)]}});return {text:e.textContent, top:r.top,bottom:r.bottom,left:r.left,right:r.right,pills}})()""")
        print("MEET", json.dumps(meet))
        await page.screenshot(path=f'.screenshots/meet_{VW}x{VH}.jpg', quality=40, full_page=False)
        for _ in range(4):
            if await page.evaluate("!!document.querySelector('[data-testid=press-start-continue-button]')"): break
            await click('dialogue-skip-button'); await page.wait_for_timeout(1500)
        await waitfor('[data-testid="game-over-block"]', 15)
        await page.wait_for_timeout(1200)
        await m('game-over-block')
        rc = await page.evaluate("""(()=>{const g=(t)=>document.querySelector(`[data-testid=${t}]`);const b=g('game-over-block').getBoundingClientRect();const bt=['press-start-continue-button','scan-my-resume-button','watch-again-button'].map(t=>{const r=g(t).getBoundingClientRect();return [t,Math.round(r.top),Math.round(r.bottom),Math.round(r.left),Math.round(r.right)]});
          return {h:b.height, ratio:b.height/innerHeight, bottomGap:innerHeight-b.bottom, num:getComputedStyle(g('days-number')).fontSize, pills:g('other-tools')?g('other-tools').children.length:0, headline:g('tool-headline').textContent, headFont:getComputedStyle(g('tool-headline')).fontFamily, btns:bt}})()""")
        print("RESULT", json.dumps(rc))
        await page.screenshot(path=f'.screenshots/result_{VW}x{VH}.jpg', quality=40, full_page=False)
        await click('press-start-continue-button')
        await waitfor('[data-testid="powerup-step"]', 15)
        await page.wait_for_timeout(2000)
        await m('powerups-screen')
        pu = await page.evaluate("""(()=>{const g=(t)=>document.querySelector(`[data-testid=${t}]`);const cards=[0,1,2].map(i=>{const r=g('powerup-card-'+i).getBoundingClientRect();return [Math.round(r.left),Math.round(r.right)]});const b=g('build-with-ai-banner').getBoundingClientRect();const d=g('powerup-dots');const cap=g('powerup-caption');
          return {cards, inView:cards.filter(c=>c[0]>=-1&&c[1]<=innerWidth+1).length, dots:d?getComputedStyle(d).display:null, banner:[Math.round(b.top),Math.round(b.bottom),Math.round(b.left),Math.round(b.right)], capFs:cap?getComputedStyle(cap).fontSize:null}})()""")
        print("POWERUPS", json.dumps(pu))
        await page.screenshot(path=f'.screenshots/powerups_{VW}x{VH}.jpg', quality=40, full_page=False)
        await click('powerup-card-0')
        await page.wait_for_timeout(2500)
        print("POWERUPS equipped-0:", await page.evaluate("!!document.querySelector('[data-testid=powerup-equipped-0]')"))
        # hi-scores
        await click('hud-hiscores-button')
        await waitfor('[data-testid="hiscores-dialog"]', 5)
        await page.wait_for_timeout(800)
        hs = await page.evaluate("""(()=>{const d=document.querySelector('[data-testid=hiscores-dialog]');const r=d.getBoundingClientRect();const close=[...d.querySelectorAll('button')].find(b=>b.textContent.includes('Close')||b.querySelector('.sr-only'));const cr=close?close.getBoundingClientRect():null;const l=document.querySelector('[data-testid=hiscores-list]');
          const tds=[...l.querySelectorAll('[data-testid^=result-leaderboard-row-]')].slice(0,6).map(row=>{const c=row.children;const job=c[2],d=c[3];const jr=job.getBoundingClientRect(),dr=d.getBoundingClientRect(),rr=row.getBoundingClientRect();return {job:job.textContent, jobTO:getComputedStyle(job).textOverflow, jobOverflowing: job.scrollWidth>job.clientWidth, days:d.textContent, daysTA:getComputedStyle(d).textAlign, daysRightGap: Math.round(rr.right-dr.right)}});
      const lsh=l.scrollHeight, lch=l.clientHeight;
      return {h:r.height, top:r.top, closeH:cr&&cr.height, closeW:cr&&cr.width, listOverflow:getComputedStyle(l).overflowY, dsh:document.documentElement.scrollHeight, lsh, lch, rows:tds}})()""")
        print("HISCORES", json.dumps(hs))
        await page.screenshot(path=f'.screenshots/hiscores_{VW}x{VH}.jpg', quality=40, full_page=False)
        await page.keyboard.press('Escape')
        await page.wait_for_timeout(800)
        # share with native share supported
        await page.evaluate("""(()=>{navigator.canShare=()=>true; navigator.share=async(d)=>{const f=d.files||[];const out=[];for(const x of f){const bm=await createImageBitmap(x);out.push(x.name+':'+x.type+':'+bm.width+'x'+bm.height)}window.__shared.push({n:f.length,out});}})()""")
        await click('powerups-next-button')
        await waitfor('[data-testid="share-step"]', 10)
        await page.wait_for_timeout(2500)
        await m('share-step')
        await click('share-my-game-over-button')
        for _ in range(40):
            s = await page.evaluate("window.__shared")
            if s: break
            await page.wait_for_timeout(500)
        print("SHARE native:", await page.evaluate("JSON.stringify(window.__shared)"), "sheet open:", await page.evaluate("!!document.querySelector('[data-testid=share-sheet]')"))
        # unsupported: go back and forward so canNative re-evaluates
        await page.evaluate("navigator.canShare=()=>false")
        await click('share-back-button'); await page.wait_for_timeout(800); await click('powerups-next-button'); await page.wait_for_timeout(1500)
        await click('share-my-game-over-button')
        await waitfor('[data-testid="share-sheet"]', 5)
        await page.wait_for_timeout(600)
        lbl = await page.evaluate("(()=>{const b=document.querySelector('[data-testid=share-download-button]');return b?b.textContent.trim():null})()")
        print("SHARE fallback sheet label:", lbl)
        await m('share-sheet')
        await click('share-download-button')
        for _ in range(40):
            if len(await page.evaluate("window.__dl")) >= 3: break
            await page.wait_for_timeout(500)
        print("DOWNLOADS:", await page.evaluate("window.__dl"))
        if VW > VH:
            lp = await page.evaluate("(()=>{const m=document.querySelector('main');const r=m.getBoundingClientRect();return {ml:getComputedStyle(m).marginLeft,l:r.left,w:r.width}})()")
            print("LANDSCAPE main", lp)
    except Exception as e:
        print("ERROR", e)
        try:
            await page.screenshot(path=f'.screenshots/err_{VW}x{VH}.jpg', quality=40, full_page=False)
        except Exception:
            pass
