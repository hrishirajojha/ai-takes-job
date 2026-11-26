
# in-page skip probe: on every 2nd new caption, dispatch pointerdown on the canvas after `delay` ms; record time to next caption
SKIP_PROBE = """(delay)=>{ if(window.__skip) return; const res=window.__skip=[]; let last=null, at=0, i=0, tapped=false;
 const cv=document.querySelector('canvas');
 const f=()=>{const c=document.querySelector('.bubble[data-testid]'); const t=c&&c.querySelector('.cap-text'); const k=c?t.getAttribute('aria-label'):null;
   if(k===last) return; const now=performance.now(); if(last!==null) res.push({line:last, dt:Math.round(now-at), tapped}); last=k; at=now; tapped=false; i++;
   if(k && i%2===0){ const my=i; setTimeout(()=>{ if(i===my){ tapped=true; (cv||document.body).dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:5,clientY:5})); } }, delay); } };
 new MutationObserver(f).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-label']}); f(); }"""
