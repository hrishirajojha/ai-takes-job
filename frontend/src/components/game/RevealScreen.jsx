import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, RotateCcw, ScanLine } from "lucide-react";
import { Caption, QuickTag, Screen, TopBar } from "./Ui";
import { desk } from "../../lib/desk3d";
import { tc } from "../../lib/api";
import { logoSrc, TOOL_DISCLAIMER } from "./TokenCoin";
import { sfx } from "../../lib/sound";
import { dialogue, useLine } from "../../lib/dialogue";
import { music } from "../../lib/music";
import { RESULT, UNEMP_RESULT, UNEMP_RESULT_INTRO } from "../../lib/lines";

const API = process.env.REACT_APP_BACKEND_URL;

const GENERIC = [["Chatbot", "bubble", "#8FE3FF"], ["Spreadsheet", "chart", "#7CE0B5"], ["Autocoder", "brackets", "#FF9EC4"]];
export const sceneTools = (r) => (r?.unemployed ? GENERIC.map(([name, kind, colour]) => ({ name, kind, colour, logoUrl: "", days: 0, eats: "" })) : (r?.tools || []).map((t) => ({
  name: t.name, kind: t.kind || "bubble", colour: t.brand_colour, logoUrl: t.logo_url ? `${API}${t.logo_url}` : "", days: t.days, eats: lc(t.task_it_eats),
})));

const lc = (s = "") => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);

export const resultIntro = (r) => r.unemployed ? UNEMP_RESULT_INTRO : [["you", `${r.days.toLocaleString("en-US")} days. Okay. *Fine.*`, { gag: "facepalm", punch: false }], ["bot", "Want power-ups?"], ["you", "*Obviously.*", { gag: "snap" }]];

const INTRO = {
  clapper: (n, e) => `${n}! I make your ${e}. *Action!*`,
  snip: (n, e) => `${n} here. Snip snip, your *${e}.*`,
  bubble: (n, e, i) => (i ? `${n}! I handle your *${e}.*` : `${n}! I type faster than *you…*`),
  brush: (n, e) => `${n}! I paint your *${e}.*`,
  chart: (n, e) => `${n}! I crunch your *${e}.*`,
  headset: (n, e) => `${n}! I answer your *${e}.*`,
  brackets: (n, e) => `${n}! I code your *${e}.*`,
};
const DAY_INTROS = [
  (n, e, d) => `${n}! I take your ${e} in *${d} days.*`,
  (n, e, d) => `${n}! Your ${e}, gone in *${d} days.*`,
  (n, e, d) => `${n}! Your ${e}? *${d} days.* Tops.`,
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
const critterIntro = (x, i, r) => withDays((d) => DAY_INTROS[i % 3](x.name, lc(x.task_it_eats || "work"), d), daysOf(x, r), r.days);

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
    you("Okay. Scan me."),
    ai("*Done.*", { gag: "flash happy", sfx: "flash", dur: 1.2 }),
    ai(bl[0] || "Your job is mostly meetings.", { coins: r.resume_words?.length ? r.resume_words : null }),
    you("Rude—", { gag: "snap" }),
    t.length ? ai(t.length > 1 ? "Meet your *replacements.*" : "Meet your *replacement.*", { shot: "tools", sfx: "badum", dur: 1.1 }) : null,
    ...t.flatMap((x, i) => [
      { who: "tool", name: x.name, idx: i, text: critterIntro(x, i, r), act: "pop1", shot: "tools", dur: 1.4 },
      i < t.length - 1 ? { shot: "tools", ...[you("Who invited you?"), you("That's *my* job.", { gag: "snap" }), ai("My *cousins.*", { gag: "happy" })][(i + r.days) % 3] } : null,
    ]),
    main
      ? { who: "tool", name: main.name, idx: 0, text: withDays((d) => `${main.name}. *${d} days.* Then… bye!`, daysOf(main, r), r.days), act: "land", sfx: "kaching", gag: "punch highfive facepalm", dur: 2.6 }
      : ai(`*${days} days.* Then… bye!`, { sfx: "kaching", gag: "punch happy facepalm", dur: 2.2 }),
    you("Can I appeal?", { gag: "snap" }),
    ai("*No.*", { gag: "sip punch", sfx: "badum", dur: 1.4 }),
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

const threat = (s = "") => s.split(/\s+/).slice(0, 6).join(" ").replace(/[.!?]+$/, "");

const UnempHead = ({ result }) => (
  <>
    {result.mode === "quick" && <span className="lp-hide max-[379px]:[&>span]:!text-[14px] max-[379px]:[&>span]:!py-0.5"><QuickTag /></span>}
    <p className="lp-rhead font-fred text-[20px] max-[379px]:text-[18px] sm:text-[24px] leading-tight text-[var(--fg)] m-0 [text-wrap:balance]" data-testid="tool-headline">AI can't take your job.</p>
    <p className="lp-rtext text-[16px] leading-snug text-[var(--muted)] m-0" data-testid="result-job-title">You don't have one. Technically, you're undefeated.</p>
  </>
);

const ResultCard = ({ result, onContinue, onReplay, onFullScan, cardRef }) => {
  const t = result.tools || [];
  const un = !!result.unemployed;
  const who = t[0]?.name || result.replacement_name;
  const btn = "pill w-full min-w-0 !px-3";
  return (
    <section ref={cardRef} data-testid="game-over-block" className="endcard endcard-pop lp-full lp-card lp-rcard pointer-events-auto mx-2 sm:mx-auto mb-[calc(env(safe-area-inset-bottom,0px)+8px)] sm:mb-[calc(env(safe-area-inset-bottom,0px)+24px)] w-auto sm:w-[min(92vw,760px)] max-h-[58dvh] max-[379px]:max-h-[66dvh] sm:max-h-[48dvh] overflow-y-auto px-4 sm:px-7 pt-3 max-[379px]:pt-2 sm:pt-5 [@media(max-height:720px)]:sm:pt-3 pb-2.5 sm:pb-4 [@media(max-height:720px)]:sm:pb-2.5">
      <div className="flex flex-col sm:flex-row items-center gap-1 sm:gap-6 text-center sm:text-left">
        <div className="sm:w-[40%] shrink-0 flex flex-col items-center leading-none" data-testid="days-block">
          <span data-testid="days-number" className="lp-rnum font-fred text-[64px] sm:text-[96px] [@media(max-height:720px)]:sm:text-[72px] leading-none">{un ? "∞" : result.days.toLocaleString("en-US")}</span>
          <span className="font-fred text-[16px] max-[379px]:text-[14px] sm:text-[22px] text-[var(--accent)] sm:mt-1">{un ? "undefeated" : "days"}</span>
        </div>
        <div className="sm:w-[60%] min-w-0 flex flex-col items-center sm:items-start gap-1 sm:gap-1.5 mt-1 max-[379px]:mt-0 sm:mt-0">
          {un ? <UnempHead result={result} /> : <>
          {result.mode === "quick" && <span className="lp-hide max-[379px]:[&>span]:!text-[14px] max-[379px]:[&>span]:!py-0.5"><QuickTag /></span>}
          <p className="lp-rhead font-fred text-[20px] max-[379px]:text-[18px] sm:text-[24px] leading-tight text-[var(--fg)] m-0 [text-wrap:balance]" data-testid="tool-headline">{t[0]?.logo_url && <img src={logoSrc(t[0])} alt="" crossOrigin="anonymous" data-testid="result-tool-logo" className="inline-block h-5 w-5 sm:h-6 sm:w-6 object-contain rounded-[5px] bg-white mr-2 align-[-2px]" onError={(e) => { e.currentTarget.style.display = "none"; }} />}<span data-testid="replacement-name" className="text-[var(--accent)]">{who}</span> takes your&nbsp;job</p>
          <p className="lp-rtext text-[16px] leading-snug text-[var(--muted)] m-0" data-testid="result-job-title">{tc(result.job_title)}. Biggest threat: {threat(result.tasks_eaten?.[0] || "you")}.</p>
          </>}
        </div>
      </div>
      <div className="mt-2.5 max-[379px]:mt-2 sm:mt-4 [@media(max-height:720px)]:sm:mt-2.5 flex flex-col gap-2 max-[379px]:gap-1.5" data-testid="reveal-details">
        <button ref={fitLabel} className={`${btn} pill-primary`} onClick={() => { sfx.click(); onContinue(); }} data-testid="press-start-continue-button">Power-ups <ArrowRight size={18} className="shrink-0" /></button>
        <div className="flex flex-col min-[380px]:flex-row gap-2">
          <button ref={fitLabel} className={btn} onClick={() => { sfx.click(); onFullScan(); }} data-testid="scan-my-resume-button"><ScanLine size={16} className="shrink-0" /> Scan my resume</button>
          <button ref={fitLabel} className={btn} onClick={onReplay} data-testid="watch-again-button"><RotateCcw size={16} className="shrink-0" /> Watch again</button>
        </div>
      </div>
      <p className="text-[14px] sm:text-[15px] leading-[1.4] text-[var(--muted)] lp-wrap text-center mt-2 sm:mt-3 [@media(max-height:720px)]:sm:mt-2 mb-0 sm:whitespace-nowrap" data-testid="entertainment-disclaimer"><span data-testid="tools-disclaimer">{un ? "For fun. Not career advice." : "For fun. Not career advice. Not affiliated with the tools shown."}</span></p>
    </section>
  );
};

export default function RevealScreen({ result, setScene, onContinue, onFullScan }) {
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
      {done && <ResultCard result={result} onContinue={onContinue} onReplay={replay} onFullScan={onFullScan} cardRef={cardRef} />}
    </Screen>
  );
}
