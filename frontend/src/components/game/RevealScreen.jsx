import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Bot, CalendarDays, Clock, Heart, RotateCcw, ScanLine, Share2, Zap } from "lucide-react";
import { Caption, QuickTag, Screen, TopBar } from "./Ui";
import { desk } from "../../lib/desk3d";
import { tc } from "../../lib/api";
import { logoSrc } from "./TokenCoin";
import { tidyWords } from "./PowerUpCards";
import { sfx } from "../../lib/sound";
import { dialogue, useLine } from "../../lib/dialogue";
import { music } from "../../lib/music";
import { REACT_YOU, RESULT, UNEMP_RESULT, UNEMP_RESULT_INTRO } from "../../lib/lines";

const API = process.env.REACT_APP_BACKEND_URL;

const GENERIC = [["Chatbot", "bubble", "#8FE3FF"], ["Spreadsheet", "chart", "#7CE0B5"], ["Autocoder", "brackets", "#FF9EC4"]];
export const sceneTools = (r) => (r?.unemployed ? GENERIC.map(([name, kind, colour]) => ({ name, kind, colour, logoUrl: "", days: 0, eats: "" })) : (r?.tools || []).map((t) => ({
  name: t.name, kind: t.kind || "bubble", colour: t.brand_colour, logoUrl: t.logo_url ? `${API}${t.logo_url}` : "", days: t.days, eats: lc(t.task_it_eats),
})));

const lc = (s = "") => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);

export const resultIntro = (r) => (r.unemployed ? UNEMP_RESULT_INTRO : []);

const DAY_INTROS = [
  (n, d) => `${n}! *${d} days.*`,
  (n, d) => `${n}. Give me *${d} days.*`,
  (n, d) => `${n}! *${d} days.* Tops.`,
];
// Lines that must say a number: built only from a computed days value, and rebuilt if the number is missing.
const daysOf = (x, r) => {
  if (Number.isFinite(x?.days) && x.days > 0) return x.days;
  console.warn("[dbai] DAYS_MISSING", x?.name);
  return r.days;
};
const withDays = (build, d, fallback) => {
  const text = build(Number(d).toLocaleString("en-US"));
  if (/\d/.test(text)) return text;
  console.warn("[dbai] DAYS_MISSING rebuild");
  return build(Number(fallback).toLocaleString("en-US"));
};
const critterIntro = (x, i, r) => withDays((d) => DAY_INTROS[i % 3](x.name, d), daysOf(x, r), r.days);

const unemployedScript = () => {
  const you = (text, o = {}) => ({ who: "you", name: "You", text, ...o });
  const ai = (text, o = {}) => ({ who: "bot", name: "The AI", text, ...o });
  return [
    ai("Scanning… job not found.", { gag: "flash", sfx: "beep", dur: 1.3 }),
    you("Yeah. That's kind of the problem—", { gag: "facepalm" }),
    ai("You're unbeatable. Nothing to *replace.*", { gag: "happy" }),
    { who: "tool", name: "The critters", text: "…Wrong desk.", act: "critters", shot: "tools", dur: 2.8 },
    ai("Want an unfair *advantage?*", { act: "hide" }),
    you("*Obviously.*", { gag: "snap" }),
  ];
};

export const buildScript = (r) => {
  if (r.unemployed) return unemployedScript();
  const bl = r.boss_lines || [];
  const t = r.tools || [];
  const days = r.days.toLocaleString("en-US");
  const you = (text, o = {}) => ({ who: "you", name: "You", text, ...o });
  const ai = (text, o = {}) => ({ who: "bot", name: "The AI", text, ...o });
  const main = t[0];
  return [
    ai(bl[0] || "Your job is mostly meetings.", { first: true, gag: "flash happy", sfx: "flash", coins: r.resume_words?.length ? r.resume_words : null }),
    t.length ? ai(t.length > 1 ? "Meet your *replacements.*" : "Meet your *replacement.*", { act: "pop", shot: "tools", sfx: "badum", gapMs: 100 }) : null,
    ...t.map((x, i) => ({ who: "tool", name: x.name, idx: i, text: critterIntro(x, i, r), shot: "tools", gapMs: 100 })),
    main
      ? { who: "tool", name: main.name, idx: 0, text: withDays((d) => `${main.name}. *${d} days.* Then… bye!`, daysOf(main, r), r.days), act: "land", sfx: "kaching", gag: "punch highfive facepalm", dur: 1.4 }
      : ai(`*${days} days.* Then… bye!`, { sfx: "kaching", gag: "punch happy facepalm", dur: 1.2 }),
    you(REACT_YOU[r.days % REACT_YOU.length], { gag: "facepalm" }),
  ].filter((l) => l && l.text);
};

const fitLabel = (btn) => {
  if (!btn) return;
  const fit = () => {
    btn.style.letterSpacing = ""; btn.style.fontSize = "";
    const over = () => btn.scrollWidth > btn.clientWidth + 1;
    for (const ls of ["0.02em", "0em"]) { if (!over()) return; btn.style.letterSpacing = ls; }
    for (let fs = 14; fs >= 13 && over(); fs--) btn.style.fontSize = `${fs}px`;
  };
  fit();
  new ResizeObserver(fit).observe(btn);
};

const threat = (s = "") => s.split(/\s+/).slice(0, 5).join(" ").replace(/[.!?,;:]+$/, "");
const THREAT_COLS = ["#7CE0B5", "#C9E27A", "#FFD27A", "#FF9A5A", "#FF5E62"];
const threatCol = (score) => THREAT_COLS[Math.min(4, Math.floor(score / 20))];

const useCount = (to, ms = 1100) => {
  const [n, setN] = useState(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? to : 0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(to); return undefined; }
    const t0 = performance.now(); let raf;
    const step = (now) => { const k = Math.min(1, (now - t0) / ms); setN(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return n;
};

// Countdown ring: fuller = fewer days left (scale tops out at 4,000 days).
const DaysRing = ({ result }) => {
  const un = !!result.unemployed;
  const n = useCount(un ? 0 : result.days);
  const fill = un ? 1 : Math.max(0.08, Math.min(1, 1 - result.days / 4000));
  const col = un ? "#7CE0B5" : threatCol(result.automation_score || 50);
  const R = 46, C = 2 * Math.PI * R;
  return (
    <div className="res-ring relative shrink-0" data-testid="days-ring">
      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={R} fill="rgba(30,24,44,.6)" stroke="rgba(255,244,234,.1)" strokeWidth="7" />
        <circle cx="50" cy="50" r={R} fill="none" stroke={col} strokeOpacity=".28" strokeWidth="12" strokeLinecap="round" className="ring-sweep" style={{ strokeDasharray: C, "--off": C * (1 - fill), "--c0": C }} />
        <circle cx="50" cy="50" r={R} fill="none" stroke={col} strokeWidth="7" strokeLinecap="round" className="ring-sweep" style={{ strokeDasharray: C, "--off": C * (1 - fill), "--c0": C }} />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span data-testid="days-number" className="res-num font-fred tnum">{un ? "∞" : n.toLocaleString("en-US")}</span>
        <span className={`font-fred ${un ? "text-[12px] tracking-normal" : "text-[14px]"} sm:text-[18px] text-[var(--accent)] mt-1`}>{un ? "undefeated" : "days"}</span>
      </span>
    </div>
  );
};

const Chip = ({ icon: Icon, children, testid }) => (
  <span className="inline-flex items-center gap-1.5 rounded-full bg-[rgba(255,244,234,.07)] px-2.5 py-1 text-[14px] font-body tnum whitespace-nowrap" data-testid={testid}><Icon size={14} className="text-[var(--accent)]" />{children}</span>
);

const ThreatMeter = ({ score }) => (
  <div className="w-full flex items-center gap-2" data-testid="threat-meter" aria-label={`Threat level ${score}%`}>
    <span className="font-fred text-[12px] tracking-[0.12em] text-[var(--muted)] shrink-0">Threat level</span>
    <span className="flex-1 flex gap-1">
      {THREAT_COLS.map((c, k) => {
        const f = Math.max(0, Math.min(1, (score - k * 20) / 20));
        return <span key={c} className="relative flex-1 h-2.5 rounded-full bg-[rgba(255,244,234,.1)] overflow-hidden"><span className="seg-grow absolute inset-y-0 left-0 rounded-full" style={{ width: `${f * 100}%`, background: c, animationDelay: `${0.25 + k * 0.12}s` }} /></span>;
      })}
    </span>
    <span className="font-body text-[14px] tnum shrink-0" data-testid="threat-score">{score}%</span>
  </div>
);

const ToolPill = ({ t, i }) => (
  <span className="inline-flex items-center gap-1.5 rounded-full bg-[rgba(30,24,44,.85)] border border-[rgba(255,244,234,.14)] pl-1 pr-2.5 py-1 text-[14px] font-body whitespace-nowrap min-w-0" data-testid={`runner-up-${i}`}>
    {t.logo_url ? <img src={logoSrc(t)} alt="" crossOrigin="anonymous" className="h-5 w-5 rounded-[5px] bg-white object-contain shrink-0" onError={(e) => { e.currentTarget.style.display = "none"; }} /> : <Bot size={16} className="shrink-0 ml-1" />}
    <span className="truncate max-w-[76px] min-[400px]:max-w-[96px] sm:max-w-[110px]">{t.name}</span><b className="font-normal text-[var(--accent)] tnum">{t.days.toLocaleString("en-US")}d</b>
  </span>
);

const ResultCard = ({ result, onContinue, onShare, onReplay, onFullScan, cardRef }) => {
  const t = result.tools || [];
  const un = !!result.unemployed;
  const who = t[0]?.name || result.replacement_name;
  const btn = "pill w-full min-w-0 !px-3";
  const skills = (result.human_skills || []).slice(0, 3);
  return (
    <section ref={cardRef} data-testid="game-over-block" className="endcard endcard-pop res-card lp-full lp-card lp-rcard pointer-events-auto mx-2 sm:mx-auto mb-[calc(env(safe-area-inset-bottom,0px)+8px)] sm:mb-[calc(env(safe-area-inset-bottom,0px)+20px)] w-auto sm:w-[min(94vw,880px)] overflow-hidden px-4 sm:px-7 pt-3 sm:pt-5 pb-2 sm:pb-3">
      <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-6">
        <div className="sm:w-[35%] shrink-0 flex flex-col items-center gap-2" data-testid="days-block">
          <DaysRing result={result} />
          {!un && (
            <div className="res-chips flex flex-wrap justify-center gap-1.5" data-testid="stat-chips">
              <Chip icon={CalendarDays} testid="stat-months">~{Math.round(result.days / 30).toLocaleString("en-US")} months</Chip>
              <Chip icon={Bot} testid="stat-automatable">{result.automation_score}% automatable</Chip>
              <Chip icon={Clock} testid="stat-weeks">{Math.round(result.days / 7).toLocaleString("en-US")} weeks</Chip>
            </div>
          )}
        </div>
        <div className="sm:w-[65%] min-w-0 w-full flex flex-col items-center sm:items-start gap-1.5 sm:gap-2 text-center sm:text-left">
          {un ? <UnempHead result={result} /> : <>
            {result.mode === "quick" && <span className="lp-hide res-quick"><QuickTag /></span>}
            <p className="lp-rhead font-fred text-[19px] max-[379px]:text-[17px] sm:text-[24px] leading-tight text-[var(--fg)] m-0 [text-wrap:balance]" data-testid="tool-headline">{t[0]?.logo_url && <img src={logoSrc(t[0])} alt="" crossOrigin="anonymous" data-testid="result-tool-logo" className="inline-block h-5 w-5 sm:h-6 sm:w-6 object-contain rounded-[5px] bg-white mr-2 align-[-2px]" onError={(e) => { e.currentTarget.style.display = "none"; }} />}<span data-testid="replacement-name" className="text-[var(--accent)]">{who}</span> takes your&nbsp;job</p>
            <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[14px] sm:text-[15px] font-body max-w-full" style={{ background: "rgba(255,110,80,.18)", color: "#FF9A7A" }} data-testid="threat-tag">
              <AlertTriangle size={15} className="shrink-0" /><span className="truncate">{threat(result.tasks_eaten?.[0] || t[0]?.task_it_eats || "Your whole job")}</span>
            </span>
            <ThreatMeter score={result.automation_score || 0} />
            {t.length > 1 && (
              <div className="flex items-center gap-1.5 flex-nowrap sm:flex-wrap justify-center sm:justify-start max-w-full min-w-0" data-testid="also-coming-row">
                <span className="text-[14px] text-[var(--muted)] font-body res-also-label">Also coming:</span>
                {t.slice(1, 3).map((x, i) => <ToolPill key={x.name} t={x} i={i} />)}
              </div>
            )}
          </>}
          {skills.length > 0 && (
            <div className="res-hearts flex items-center gap-1.5 flex-wrap justify-center sm:justify-start" data-testid="ai-cant-eat-row">
              <span className="text-[14px] text-[var(--muted)] font-body max-[639px]:hidden">AI can't eat:</span>
              {skills.map((x, i) => <span key={i} className={`inline-flex items-center gap-1 rounded-full bg-[rgba(255,127,176,.14)] text-[#FFC2DA] px-2.5 py-0.5 text-[14px] font-human whitespace-nowrap ${i > 1 ? "max-[639px]:hidden" : ""}`} data-testid={`result-human-skill-${i}`}><Heart size={12} className="fill-[#FF7FB0] text-[#FF7FB0]" />{clip3(x)}</span>)}
            </div>
          )}
        </div>
      </div>
      <div className="mt-2.5 sm:mt-3 flex flex-col gap-1" data-testid="reveal-details">
        <div className="flex flex-row gap-2">
          <button ref={fitLabel} className={`${btn} pill-primary`} onClick={() => { sfx.click(); onShare(); }} data-testid="result-share-button"><Share2 size={17} className="shrink-0" /> Share</button>
          <button ref={fitLabel} className={btn} onClick={() => { sfx.click(); onContinue(); }} data-testid="press-start-continue-button"><Zap size={17} className="shrink-0" /> Power-ups</button>
        </div>
        <div className="flex flex-wrap items-center justify-center sm:justify-between gap-x-4 text-[14px] text-[var(--muted)]">
          <span className="flex items-center gap-4">
            <button className="underline underline-offset-4 min-h-[44px] px-1 inline-flex items-center gap-1.5 hover:text-[var(--fg)]" onClick={onReplay} data-testid="watch-again-button"><RotateCcw size={14} /> Watch again</button>
            {result.mode === "quick" && <button className="underline underline-offset-4 min-h-[44px] px-1 inline-flex items-center gap-1.5 hover:text-[var(--fg)]" onClick={() => { sfx.click(); onFullScan(); }} data-testid="scan-my-resume-button"><ScanLine size={14} /> Scan my resume</button>}
          </span>
          <span className="whitespace-nowrap leading-[1.4]" data-testid="entertainment-disclaimer"><span data-testid="tools-disclaimer">{un ? "For fun. Not career advice." : <>For fun. Not career advice.<span className="hidden sm:inline"> Not affiliated with the tools.</span></>}</span></span>
        </div>
      </div>
    </section>
  );
};

const UnempHead = ({ result }) => (
  <>
    {result.mode === "quick" && <span className="lp-hide res-quick"><QuickTag /></span>}
    <p className="lp-rhead font-fred text-[20px] max-[379px]:text-[18px] sm:text-[24px] leading-tight text-[var(--fg)] m-0 [text-wrap:balance]" data-testid="tool-headline">AI can't take your job.</p>
    <p className="lp-rtext text-[16px] leading-snug text-[var(--muted)] m-0" data-testid="result-job-title">You don't have one. Technically, you're undefeated.</p>
  </>
);

const clip3 = (x) => tidyWords(x, 3);

export default function RevealScreen({ result, setScene, onContinue, onShare, onFullScan }) {
  const script = useMemo(() => buildScript(result), [result]);
  const [done, setDone] = useState(false);
  const [playKey, setPlayKey] = useState(0);
  const capRef = useRef(null), cardRef = useRef(null);
  const line = useLine();

  useEffect(() => {
    desk.hideItems(); desk.clearPaper(); desk.slump(false);
    sfx.alarm();
    desk.setHandlers({ onChime: sfx.chime });
  }, []);

  useEffect(() => {
    setScene((s) => ({ ...s, phase: "reveal", script: done ? null : script, playKey, onDone: () => setDone(true) }));
    music.setMode(done ? "calm" : "reveal");
    if (done) { desk.setShot("result", 0); dialogue.screen("result", { intro: resultIntro(result), idle: result.unemployed ? UNEMP_RESULT : RESULT, toolName: result.tools?.[0]?.name || result.replacement_name }); }
    else dialogue.stop("result");
  }, [done, playKey, script, setScene]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => { dialogue.stop("result"); setScene((s) => ({ ...s, script: null })); }, [setScene]);

  useEffect(() => {
    if (!done) { desk.setFrameRect(null); return; }
    const sync = () => {
      const c = capRef.current?.getBoundingClientRect(), k = cardRef.current?.getBoundingClientRect();
      if (window.matchMedia("(orientation: landscape) and (max-height: 500px)").matches) desk.setFrameRect(null);
      else if (c && k) desk.setFrameRect({ top: c.bottom + 8, bottom: k.top - 8, max: 2.6 });
    };
    sync();
    const ro = new ResizeObserver(sync);
    [capRef.current, cardRef.current].forEach((el) => el && ro.observe(el));
    window.addEventListener("resize", sync);
    return () => { ro.disconnect(); window.removeEventListener("resize", sync); desk.setFrameRect(null); };
  }, [done]);

  const replay = () => { sfx.click(); setDone(false); setPlayKey((k) => k + 1); };

  return (
    <Screen testid="reveal-screen">
      <TopBar testid="reveal-hud" extra={window.innerWidth < 640 ? null : <span className="font-fred text-[14px] text-[var(--muted)] hidden sm:inline-block truncate max-w-[30vw] align-middle" data-testid="reveal-hud-player">{tc(result.job_title)}</span>} />
      {done && <div ref={capRef} className="lp-capfix h-[64px] sm:h-[72px] shrink-0" aria-hidden="true" />}
      {done && <Caption small line={line} fallback="Rounding down. Sorry." testid="result-caption" />}
      <div className="flex-1" />
      {done && <ResultCard result={result} onContinue={onContinue} onShare={onShare} onReplay={replay} onFullScan={onFullScan} cardRef={cardRef} />}
    </Screen>
  );
}
