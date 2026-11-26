
# in-page caption observer: logs [perf ms, testid, speaker, text] whenever caption text changes
OBS = """(()=>{ if(window.__capLog) return; window.__capLog=[]; let last=null;
 const f=()=>{const c=document.querySelector('.bubble[data-testid]'); const t=c&&c.querySelector('.cap-text'); const k=c?c.dataset.testid+'|'+t.getAttribute('aria-label'):null;
   if(k!==last){ last=k; window.__capLog.push([Math.round(performance.now()), Date.now(), k]); } };
 new MutationObserver(f).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-label']}); f(); })()"""

async def caplog(page, since=0):
    lg = await page.evaluate("window.__capLog||[]")
    prev = None
    for p, d, k in lg[since:]:
        print(f"   perf={p} wall={d % 1000000} dt={(p - prev) if prev else 0}ms  {k}")
        prev = p
    return len(lg)
