def edit(p, reps):
    s=open(p).read()
    for a,b in reps:
        assert a in s, (p,a[:60]); s=s.replace(a,b,1)
    open(p,'w').write(s)
edit('index.css',[('  .lp-icon { width: 48px !important; padding: 0 !important; }','  .lp-icon { width: 48px !important; padding: 0 !important; }\n  header[data-testid] { padding-left: 12px !important; padding-right: 12px !important; gap: 6px !important; }\n  header[data-testid] > div { gap: 4px !important; }')])
edit('components/game/PowerUpCards.jsx',[('data-testid={`powerup-bonus-${i}`}>{bonus}</span>','data-testid={`powerup-bonus-${i}`}>{un ? <><span className="pc-long">{bonus}</span><span className="pc-short">+1 ★</span></> : bonus}</span>'),
('<span className="pc-week hidden [@media(max-height:759px)]:block mt-1','<span className="pc-week hidden [@media(max-height:759px)]:block max-[559px]:block mt-1')])
edit('index.css',[('  .pcard-c .pc-days { flex-shrink: 0; gap: 6px; }','  .pcard-c .pc-days { flex-shrink: 0; gap: 6px; }\n  .pcard-c .pc-long { display: none; }')])
edit('components/game/PowerUpStep.jsx',[('className="fade font-fred text-[13px] min-[560px]:text-[15px] text-[var(--accent)] whitespace-nowrap">{un ?','className="fade font-fred text-[13px] min-[560px]:text-[15px] text-[var(--accent)] whitespace-nowrap max-[439px]:hidden lp-hide">{un ?'),
('{un ? <>MAX LEVEL<span className="hidden min-[400px]:inline">: Builder</span></> : "+∞ days"}','{un ? <>MAX<span className="hidden min-[400px]:inline lp-hide"> LEVEL: Builder</span></> : "+∞ days"}')])
edit('components/game/PowerUpsScreen.jsx',[('<span className="hidden min-[400px]:inline">Continue?</span>','<span className="hidden min-[400px]:inline lp-hide">Continue?</span>')])
