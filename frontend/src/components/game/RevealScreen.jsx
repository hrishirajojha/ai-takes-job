import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, RotateCcw, SkipForward } from "lucide-react";
import { Caption, Hearts, QuickTag, Screen, TopBar, frame } from "./Ui";
import { desk } from "../../lib/desk3d";
import { useReducedMotion } from "../../lib/hooks";
import { tc } from "../../lib/api";
import { TokenCoin, TOOL_DISCLAIMER } from "./TokenCoin";
import { sfx } from "../../lib/sound";

const REACT = ["Wait. Did I train you on my own files?", "Cool. Cool cool cool. Cool.", "Can I at least keep my parking spot?"];

const buildScript = (r) => {
  const bl = r.boss_lines;
  const t = r.tools || [];
  if (t.length) {
    const days = r.days.toLocaleString("en-US");
    return [
      { who: "bot", shot: "wide", text: t.length > 1 ? "Meet the team that's onboarding." : "Meet your replacement.", tools: true, hold: t.length * 900 + 1200 },
      { who: "bot", shot: "wide", text: `Hi. I'm ${t[0].name}. I'll take it from here in ${days} days.`, badge: true },
      { who: "you", text: REACT[r.days % REACT.length], slump: true },
      { who: "bot", shot: "wide", text: bl[0], coins: true },
      { who: "bot", text: t[0].line || bl[1] },
      { who: "bot", text: bl[2] || bl[1] },
    ].filter((l) => l.text);
  }
  return [
    { who: "you", text: r.mode === "quick" ? `${tc(r.job_title)}. That's me. Be nice.` : "Okay. Scan my resume. Be nice." },
    { who: "bot", shot: "wide", text: bl[0], coins: true },
    { who: "bot", text: bl[1] },
    { who: "you", text: "So how long do I have?" },
    { who: "bot", text: `${r.days.toLocaleString("en-US")} days.` },
    { who: "you", text: r.days < 365 ? "That's… not even one appraisal cycle." : "That's… weirdly specific.", slump: true },
    { who: "bot", text: bl[2] || "I rounded down. You're welcome." },
  ].filter((l) => l.text);
};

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

const ToolPills = ({ tools }) => {
  const refs = useRef([]);
  useEffect(() => {
    let raf;
    const loop = () => {
      tools.forEach((_, i) => {
        const el = refs.current[i];
        if (!el) return;
        const p = desk.screenPos && desk.tokenScreen(i);
        el.style.opacity = p ? "1" : "0";
        if (p) el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -100%)`;
      });
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [tools]);
  return tools.map((t, i) => (
    <span key={t.name} ref={(el) => { refs.current[i] = el; }} data-testid={`tool-pill-${i}`} className="fixed left-0 top-0 z-20 pointer-events-none opacity-0 max-w-[170px] md:max-w-[240px] rounded-2xl bg-[rgba(30,24,44,.86)] px-3 py-1.5 text-center text-[13px] leading-tight shadow-[0_8px_20px_-8px_rgba(0,0,0,.8)]">
      <b className="font-fred font-semibold text-[14px]" style={{ color: t.brand_colour === "#000000" || t.brand_colour === "#111111" ? "#FFB067" : undefined }}>{t.name}</b> · {t.days.toLocaleString("en-US")} days<br /><span className="text-[var(--muted)]">eats: {t.task_it_eats}</span>
    </span>
  ));
};

const SpinNumber = ({ target, instant, onLand }) => {
  const [n, setN] = useState(instant ? target : 100);
  useEffect(() => {
    if (instant) { onLand(); return undefined; }
    const start = performance.now();
    const id = setInterval(() => {
      if (performance.now() - start > 1100) { clearInterval(id); setN(target); onLand(); } else { setN(100 + Math.floor(Math.random() * 9000)); sfx.tick(); }
    }, 60);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <span data-testid="days-number">{n.toLocaleString("en-US")}</span>;
};

const ResultCard = ({ result, shake, landed, onLand, reduced, onContinue, onReplay }) => (
  <section data-testid="game-over-block" className={`glass pointer-events-auto rise mx-3 mb-4 md:mx-auto md:w-[540px] p-5 md:p-7 text-center flex flex-col items-center gap-2 ${shake ? "shake" : ""}`}>
    {result.mode === "quick" && <QuickTag />}
    <p className="font-fred font-semibold text-[18px] text-[var(--accent)]"><span data-testid="game-over-title">Game over.</span> Continue?</p>
    <div className="font-fred font-bold leading-none" style={{ fontSize: "clamp(76px, 22vw, 120px)" }}>
      <SpinNumber target={result.days} instant={reduced} onLand={onLand} /> <span className="text-[0.32em] text-[var(--accent)]">days</span>
    </div>
    {result.tools?.length ? (
      <>
        <p className="font-fred font-semibold text-[20px] text-[var(--fg)] max-w-[440px] flex items-center justify-center gap-3" data-testid="tool-headline">
          <TokenCoin tool={result.tools[0]} size={44} testid="main-tool-token" />
          <span><span data-testid="replacement-name">{result.tools[0].name}</span> takes your job in {result.days.toLocaleString("en-US")} days.</span>
        </p>
        {result.tools.length > 1 && (
          <div className="flex flex-wrap justify-center gap-2 text-[14px] text-[var(--muted)]" data-testid="other-tools">
            {result.tools.slice(1).map((t) => <span key={t.name} className="inline-flex items-center gap-1.5"><TokenCoin tool={t} size={22} /> {t.name} · {t.days.toLocaleString("en-US")} days</span>)}
          </div>
        )}
      </>
    ) : (
      <p className="text-[17px] text-[var(--muted)] max-w-[420px]">
        before <b className="text-[var(--fg)]" data-testid="replacement-name">{result.replacement_name}</b> takes your job as <span data-testid="result-job-title">{tc(result.job_title)}</span>.
      </p>
    )}
    {landed && (
      <div data-testid="reveal-details" className="fade flex flex-col items-center gap-3 w-full mt-1">
        <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-[15px]">
          <span className="flex items-center gap-2">Skills AI can't eat <Hearts filled={Math.max(1, Math.min(3, result.human_skills.length))} testid="details-hearts" /></span>
          <span>Tasks lost <b className="text-[var(--accent)]">{result.automation_score}%</b></span>
        </div>
        <p data-testid="tasks-eaten-text" className="text-[15px] text-[var(--muted)]">Already eating: {result.tasks_eaten.join(" · ")}</p>
        <div className="flex flex-wrap justify-center gap-3 mt-1">
          <button className="pill pill-primary" onClick={() => { sfx.click(); onContinue(); }} data-testid="press-start-continue-button">Get power-ups <ArrowRight size={18} /></button>
          <button className="pill" onClick={onReplay} data-testid="watch-again-button"><RotateCcw size={16} /> Watch again</button>
        </div>
      </div>
    )}
    <p className="text-[13px] text-[var(--muted)] mt-1" data-testid="entertainment-disclaimer">For entertainment. Not career advice.</p>
    {result.tools?.length > 0 && <p className="text-[12px] text-[var(--muted)]" data-testid="tools-disclaimer">{TOOL_DISCLAIMER}</p>}
  </section>
);

export default function RevealScreen({ result, onContinue }) {
  const reduced = useReducedMotion();
  const script = useMemo(() => buildScript(result), [result]);
  const [idx, setIdx] = useState(-1);
  const [done, setDone] = useState(false);
  const [landed, setLanded] = useState(false);
  const [laugh, setLaugh] = useState(false);
  const [shake, setShake] = useState(false);
  const idxRef = useRef(idx);
  idxRef.current = idx;

  const next = useCallback(() => {
    if (idxRef.current >= script.length - 1) setDone(true);
    else setIdx((i) => i + 1);
  }, [script.length]);

  useEffect(() => {
    desk.setMode("idle"); desk.hideItems(); desk.clearPaper(); frame("wide", 0, 0);
    desk.setTools(result.tools || []);
    desk.setHandlers({ onChime: sfx.chime });
    if (!reduced) sfx.alarm();
    const t = setTimeout(() => setIdx(0), reduced ? 0 : 700);
    return () => { clearTimeout(t); desk.setHandlers({ onTap: null }); desk.talk(null); desk.slump(false); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    desk.setHandlers({ onTap: done ? null : next, onItem: null });
    if (done) { desk.talk(null); frame("wide", 0.35, 0.95); return undefined; }
    if (idx < 0) return undefined;
    const l = script[idx];
    desk.talk(l.who);
    frame(l.shot || l.who, 0, 0);
    desk.slump(idx >= script.findIndex((x) => x.slump) && script.some((x) => x.slump));
    const quiet = setTimeout(() => desk.talk(null), Math.min(2400, l.text.length * 45));
    if (l.tools) desk.popTools();
    if (l.badge) desk.badge();
    const adv = setTimeout(next, Math.max(2800, l.text.length * 60) + (l.coins && !reduced ? 2200 : 0) + (reduced ? 0 : l.hold || 0));
    return () => { clearTimeout(quiet); clearTimeout(adv); };
  }, [idx, done, next, script, reduced]);

  const land = useCallback(() => {
    setLanded(true);
    if (!reduced) { sfx.jackpot(); setShake(true); setTimeout(() => setShake(false), 340); }
    setTimeout(() => { setLaugh(true); desk.laugh(2.4); sfx.laugh(); }, reduced ? 0 : 600);
    setTimeout(() => setLaugh(false), reduced ? 2400 : 3200);
  }, [reduced]);

  const replay = () => { sfx.click(); desk.setTools(result.tools || []); setLanded(false); setLaugh(false); setDone(false); setIdx(0); };
  const toolsShown = (result.tools || []).length > 0 && (done || (idx >= 0 && script.findIndex((x) => x.tools) <= idx));
  const line = !done && idx >= 0 ? script[idx] : null;

  return (
    <Screen testid="reveal-screen">
      <TopBar testid="reveal-hud" extra={<span className="text-[14px] text-[var(--muted)] hidden sm:inline" data-testid="reveal-hud-player">{result.initials} · {tc(result.job_title)}</span>} />
      {line && <Caption who={line.who === "bot" ? result.replacement_name : `You · ${result.initials}`} text={line.text} testid="dialogue-caption" />}
      {done && laugh && <Caption who={result.replacement_name} text="Ha. Ha. Ha." testid="boss-laugh-tag" />}
      {line?.coins && !reduced && <WordCoins key={idx} words={result.resume_words} />}
      {toolsShown && <ToolPills tools={result.tools} />}
      <div className="flex-1" />
      {done ? (
        <ResultCard result={result} shake={shake} landed={landed} onLand={land} reduced={reduced} onContinue={onContinue} onReplay={replay} />
      ) : (
        <div className="pointer-events-auto flex items-center justify-center gap-3 px-4 pb-6" data-testid="dialogue-controls">
          <span className="text-[14px] text-[var(--fg)] drop-shadow-[0_2px_6px_rgba(0,0,0,.7)] hidden sm:inline">Tap the scene to continue</span>
          <button className="pill" onClick={() => { sfx.click(); next(); }} data-testid="dialogue-next-button">Next</button>
          <button className="pill" onClick={() => { sfx.click(); setDone(true); }} data-testid="dialogue-skip-button"><SkipForward size={16} /> Skip</button>
        </div>
      )}
    </Screen>
  );
}
