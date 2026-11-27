import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FastForward } from "lucide-react";
import { Caption } from "./Ui";
import { desk } from "../../lib/desk3d";
import { useReducedMotion } from "../../lib/hooks";
import { sfx } from "../../lib/sound";
import { preloadVoices, speak, stopVoice } from "../../lib/voice";
import { fireGag, silentMs, voiceOpts } from "../../lib/dialogue";
import { fastStore } from "../../lib/sound";
import { music } from "../../lib/music";


const Coin = ({ c, onDone }) => {
  const ref = useRef(null);
  useEffect(() => {
    const dx = c.b.x - c.a.x, dy = c.b.y - c.a.y;
    const an = ref.current.animate([
      { transform: "translate(-50%,-50%) scale(.6)", opacity: 0 },
      { transform: `translate(calc(-50% + ${dx * 0.5}px), calc(-50% + ${dy * 0.5 - 90}px)) scale(1)`, opacity: 1, offset: 0.5 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.3)`, opacity: 0.2 },
    ], { duration: 900, easing: "ease-in-out", fill: "forwards" });
    an.onfinish = onDone;
    return () => an.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <span ref={ref} data-testid="resume-word-coin" className="fixed z-30 pointer-events-none px-3 py-1.5 rounded-full font-fred font-semibold text-[15px] bg-[#FFD27A] text-[#2A1608] shadow-[0_0_18px_rgba(255,210,122,.7)] whitespace-nowrap" style={{ left: c.a.x, top: c.a.y }}>
      {c.w}
    </span>
  );
};

const WordCoins = ({ words }) => {
  const [list, setList] = useState([]);
  useEffect(() => {
    const timers = words.map((w, i) => setTimeout(() => {
      const a = desk.screenPos("you"), b = desk.screenPos("bot");
      if (a && b) setList((l) => [...l, { id: i, w, a, b }]);
    }, 400 + i * 380));
    return () => timers.forEach(clearTimeout);
  }, [words]);
  return list.map((c) => <Coin key={c.id} c={c} onDone={() => { sfx.nom(); setList((l) => l.filter((x) => x.id !== c.id)); }} />);
};

const ToolTags = ({ tools }) => {
  const refs = useRef([]);
  useEffect(() => {
    let raf;
    const loop = () => {
      const W = window.innerWidth, H = window.innerHeight, placed = [];
      tools.forEach((_, i) => {
        const el = refs.current[i];
        if (!el) return;
        const p = desk.tokenScreen(i);
        el.style.opacity = p ? "1" : "0";
        if (!p) return;
        const w = el.offsetWidth, h = el.offsetHeight;
        let x = Math.min(Math.max(p.x - w / 2, 12), W - 12 - w);
        let y = p.y + 10;
        const hit = () => placed.find((r) => x < r.x + r.w + 8 && x + w + 8 > r.x && y < r.y + r.h + 8 && y + h + 8 > r.y);
        for (let r = hit(), n = 0; r && n < 6; r = hit(), n++) y = r.y + r.h + 8;
        y = Math.min(Math.max(y, 12), H - 12 - h);
        placed.push({ x, y, w, h });
        el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
      });
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [tools]);
  return tools.map((t, i) => (
    <div key={t.name} ref={(el) => { refs.current[i] = el; }} className="tag tag-2l" data-testid={`tool-pill-${i}`}>
      <b className="nm inline-flex items-center justify-center gap-1.5">{t.logoUrl && <img src={t.logoUrl} alt="" crossOrigin="anonymous" className="h-5 w-5 object-contain rounded-[4px] bg-white" onError={(e) => { e.currentTarget.style.display = "none"; }} />}{t.name}</b>
      <b className="dd">{t.days.toLocaleString("en-US")}{"\u00A0"}days</b>
      <span className="eats">eats {t.eats}</span>
    </div>
  ));
};

export const ScenePlayer = ({ script, tools = [], playKey, onDone }) => {
  const reduced = useReducedMotion();
  const [idx, setIdx] = useState(-1);
  const [shown, setShown] = useState(null);
  const idxRef = useRef(idx);
  idxRef.current = idx;
  const next = useCallback(() => setIdx((i) => (i < script.length ? i + 1 : i)), [script.length]);

  useEffect(() => {
    desk.resetTools();
    setIdx(-1);
    const tm = setTimeout(() => setIdx(0), reduced ? 0 : 250);
    return () => { clearTimeout(tm); desk.talk(null); desk.mood(""); desk.setHandlers({ onTap: null }); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playKey]);

  useEffect(() => {
    if (idx < 0) return undefined;
    if (idx >= script.length) {
      desk.talk(null); desk.mood(""); desk.setShot("wide", 0); desk.setHandlers({ onTap: null });
      onDone?.();
      return undefined;
    }
    const l = script[idx];
    desk.setHandlers({ onTap: next });
    desk.setShot(l.shot || l.who, 0);
    desk.mood(l.mood);
    if (l.act === "pop") { desk.setShot("tools", 0); desk.popTools(); }
    if (l.act === "pop1") desk.popOne(l.idx);
    if (l.act === "critters") desk.critterGag();
    if (l.act === "hide") desk.hideTools();
    if (l.act === "land") { desk.landMain(); setTimeout(() => { sfx.thud(); music.sting(); }, reduced ? 0 : 850); }
    let alive = true, tm;
    const extra = l.coins && !reduced ? 700 : 0;
    const cut = /—$/.test(l.text.trim()) && idx + 1 < script.length;
    const k = fastStore.get() ? 0.5 : 1;
    const t0 = performance.now();
    const sp = speak(l, { ...voiceOpts(l), cutEarly: cut, lateMs: silentMs(l.text) }, (karaoke) => {
      if (!alive) return;
      setShown({ idx, karaoke, at: performance.now() });
      desk.talk(l.who, l.name);
      fireGag(l);
    });
    preloadVoices(script.slice(idx + 1, idx + 3));
    sp.then((r) => {
      if (!alive) return;
      const el = performance.now() - t0;
      const base = r.played ? (cut ? 0 : (l.gapMs ?? 120) * k) : Math.max(0, silentMs(l.text) - el + (cut ? -250 : 0));
      tm = setTimeout(next, Math.max(base, (l.dur || 0) * 1000 * k - el) + extra * k);
    });
    return () => { alive = false; clearTimeout(tm); stopVoice(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx]);

  const line = useMemo(() => (idx >= 0 && idx < script.length && shown?.idx === idx ? { ...script[idx], karaoke: shown.karaoke, at: shown.at } : null), [idx, script, shown]);
  if (idx >= script.length) return null;
  return (
    <>
      {line && <Caption line={line} testid="dialogue-caption" />}
      {line?.coins && !reduced && <WordCoins key={idx} words={line.coins} />}
      {tools.every((t) => t.days) && <ToolTags tools={tools} />}
      <span className="fixed left-4 bottom-[calc(env(safe-area-inset-bottom,0px)+24px)] z-20 text-[15px] text-[var(--fg)] bg-[rgba(26,20,38,.82)] rounded-full px-4 py-2 pointer-events-none hidden sm:inline" data-testid="tap-hint">Tap to continue</span>
      <div className="fixed right-4 bottom-[calc(env(safe-area-inset-bottom,0px)+16px)] z-20 flex gap-2 pointer-events-auto" data-testid="dialogue-controls">
        <button className="pill" onClick={() => { sfx.click(); desk.setHandlers({ onTap: null }); setIdx(script.length); }} data-testid="dialogue-skip-button">Skip <FastForward size={16} className="fill-current" /></button>
        <button className="pill" onClick={() => { sfx.click(); next(); }} data-testid="dialogue-next-button">Next</button>
      </div>
    </>
  );
};
