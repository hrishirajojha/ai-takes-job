# Iteration 13: shared helpers - caption sampler (speech bubble, karaoke, punch words), voice request log
import os, time
APP = os.environ.get('APP_URL')

CAP = """(()=>{const c=document.querySelector('.bubble[data-testid]'); if(!c) return null; const t=c.querySelector('.cap-text'); const r=c.getBoundingClientRect(); const tail=c.querySelector('.bubble-tail');
 const kws=[...c.querySelectorAll('.kw')]; return {id:c.dataset.testid, sp:c.dataset.speaker, who:(c.querySelector('.who')||{}).innerText, txt:t&&t.getAttribute('aria-label'), n:kws.length, on:kws.filter(k=>k.classList.contains('kw-on')).length,
 hot:kws.filter(k=>k.className.includes('accent')).map(k=>k.innerText.trim()), side:tail&&tail.dataset.side, box:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]};})()"""


class Log:
    def __init__(self, page):
        self.page, self.t0, self.caps, self.voice, self.errs = page, time.time(), [], [], []
        page.on('request', lambda r: self.voice.append((round(time.time() - self.t0, 1), r.url.split('/')[-1][:40])) if '/api/voice/' in r.url else None)
        page.on('console', lambda m: self.errs.append(m.text[:200]) if m.type == 'error' else None)
        page.on('pageerror', lambda e: self.errs.append('PAGEERR ' + str(e)[:200]))

    async def sample(self, secs, step=120, stop=None):
        end = time.time() + secs
        while time.time() < end:
            c = await self.page.evaluate(CAP)
            key = (c['id'], c['txt']) if c else None
            last = self.caps[-1] if self.caps else None
            now = round(time.time() - self.t0, 2)
            if c and (not last or last['key'] != key):
                c['key'] = key; c['t'] = now; c['partial'] = c['on'] < c['n']; c['maxon'] = c['on']
                self.caps.append(c)
            elif c and last:
                last['maxon'] = max(last['maxon'], c['on']); last['side_last'] = c['side']; last['box_last'] = c['box']
            if stop and await self.page.evaluate(stop):
                return True
            await self.page.wait_for_timeout(step)
        return False

    def dump(self, since=0):
        for c in self.caps[since:]:
            print(f"  {c['t']:>6}s [{c['id']}] {c['who']}({c['sp']}): {c['txt']!r} words={c['n']} firstOn={c['on']} hot={c['hot']} tail={c['side']} box={c['box']}")
        return len(self.caps)
