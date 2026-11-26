import { useEffect, useMemo, useState } from "react";
import { ArrowRight, RotateCcw, ScanLine } from "lucide-react";
import { QuickTag, Screen, TopBar } from "./Ui";
import { desk } from "../../lib/desk3d";
import { tc } from "../../lib/api";
import { TOOL_DISCLAIMER } from "./TokenCoin";
import { sfx } from "../../lib/sound";

const API = process.env.REACT_APP_BACKEND_URL;
const REACT = ["That's… weirdly specific.", "Wait. Did I train you on my own files?", "Can I at least keep my parking spot?"];

export const sceneTools = (r) => (r?.tools || []).map((t) => ({
  name: t.name, kind: t.kind || "bubble", colour: t.brand_colour, logoUrl: t.logo_url ? `${API}${t.logo_url}` : "", days: t.days, eats: lc(t.task_it_eats),
}));

const lc = (s = "") => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
const eatsLine = (rest) => {
  const all = rest.map((x) => `${x.name} eats your ${lc(x.task_it_eats)}.`);
  const both = all.join(" ");
  return both.length < 80 ? both : all[0];
};
const article = (s) => (/^[aeiou]/i.test(s) ? "an" : "a");

export const buildScript = (r) => {
  const bl = r.boss_lines || [];
  const t = r.tools || [];
  const days = r.days.toLocaleString("en-US");
  const job = (r.job_title || "").toLowerCase();
  const you = (text, o = {}) => ({ who: "you", name: "You", text, ...o });
  const ai = (text, o = {}) => ({ who: "bot", name: "The AI", text, ...o });
  const opener = you(r.mode === "quick" ? `I'm ${article(job)} ${job}.` : "Okay. Scan my resume. Be nice.");
  const roast = ai(bl[0], { coins: r.resume_words?.length ? r.resume_words : null });
  const ask = you("So who's coming for my job?");
  const react = you(REACT[r.days % REACT.length], { mood: "shock" });
  if (!t.length) return [opener, roast, ask, ai(`Me. In ${days} days.`), react].filter((l) => l.text);
  const main = t[0], rest = t.slice(1);
  return [
    opener, roast, ask,
    ai(t.length > 1 ? "Meet your replacements." : "Meet your replacement.", { act: "pop", shot: "tools", dur: 4.4 }),
    rest.length ? ai(eatsLine(rest), { shot: "tools", dur: 3.8 }) : null,
    { who: "tool", name: main.name, text: `Hi. I'm ${main.name}. I'll take it from here in ${days} days.`, act: "land", dur: 4.2 },
    react,
    { who: "tool", name: main.name, text: main.line || bl[2] || "I rounded down. You're welcome." },
  ].filter((l) => l && l.text);
};

const ResultCard = ({ result, onContinue, onReplay, onFullScan }) => {
  const t = result.tools || [];
  const who = t[0]?.name || result.replacement_name;
  return (
    <section data-testid="game-over-block" className="endcard endcard-pop pointer-events-auto mx-auto mb-[calc(env(safe-area-inset-bottom,0px)+24px)] w-[min(92vw,470px)] px-6 pt-5 pb-5 text-center">
      {result.mode === "quick" && <div className="mb-1"><QuickTag /></div>}
      <p className="text-[18px] text-[var(--muted)] m-0" data-testid="tool-headline"><span data-testid="replacement-name">{who}</span> takes your job in</p>
      <div className="font-fred font-bold leading-none my-1.5" style={{ fontSize: "clamp(64px, 18vw, 96px)" }}>
        <span data-testid="days-number">{result.days.toLocaleString("en-US")}</span> <small className="text-[0.34em] font-semibold text-[var(--accent)]">days</small>
      </div>
      <p className="text-[18px] text-[var(--muted)] m-0" data-testid="result-job-title">{tc(result.job_title)}. Biggest threat: {result.tasks_eaten?.[0] || "you"}.</p>
      {t.length > 1 && (
        <div className="flex gap-2 justify-center flex-wrap mt-3" data-testid="other-tools">
          {t.slice(1).map((x) => <span key={x.name} className="text-[14px] text-[var(--muted)] border border-[rgba(255,244,234,.42)] rounded-full px-2.5 py-1">{x.name}: {x.days.toLocaleString("en-US")} days</span>)}
        </div>
      )}
      <div className="flex gap-2.5 justify-center flex-wrap mt-4" data-testid="reveal-details">
        <button className="pill pill-primary" onClick={() => { sfx.click(); onContinue(); }} data-testid="press-start-continue-button">Get power-ups <ArrowRight size={18} /></button>
        <button className="pill" onClick={() => { sfx.click(); onFullScan(); }} data-testid="scan-my-resume-button"><ScanLine size={16} /> Scan my resume</button>
        <button className="pill" onClick={onReplay} data-testid="watch-again-button"><RotateCcw size={16} /> Watch again</button>
      </div>
      {t.length > 0 && <p className="text-[12px] text-[var(--muted)] opacity-80 mt-3.5 mb-0" data-testid="tools-disclaimer">{TOOL_DISCLAIMER}</p>}
      <p className="text-[12px] text-[var(--muted)] opacity-80 mt-1 mb-0" data-testid="entertainment-disclaimer">For entertainment. Not career advice.</p>
    </section>
  );
};

export default function RevealScreen({ result, setScene, onContinue, onFullScan }) {
  const script = useMemo(() => buildScript(result), [result]);
  const [done, setDone] = useState(false);
  const [playKey, setPlayKey] = useState(0);

  useEffect(() => {
    desk.hideItems(); desk.clearPaper(); desk.slump(false);
    sfx.alarm();
    desk.setHandlers({ onChime: sfx.chime });
  }, []);

  useEffect(() => {
    setScene((s) => ({ ...s, phase: "reveal", script: done ? null : script, playKey, onDone: () => setDone(true) }));
    if (done) { desk.setShot("wide", 0.35); desk.talk(null); }
  }, [done, playKey, script, setScene]);

  useEffect(() => () => setScene((s) => ({ ...s, script: null })), [setScene]);

  const replay = () => { sfx.click(); setDone(false); setPlayKey((k) => k + 1); };

  return (
    <Screen testid="reveal-screen">
      <TopBar testid="reveal-hud" extra={<span className="font-fred text-[14px] text-[var(--muted)] hidden sm:inline" data-testid="reveal-hud-player">{result.initials} · {tc(result.job_title)}</span>} />
      <div className="flex-1" />
      {done && <ResultCard result={result} onContinue={onContinue} onReplay={replay} onFullScan={onFullScan} />}
    </Screen>
  );
}
