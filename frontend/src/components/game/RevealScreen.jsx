import { useEffect, useMemo, useState } from "react";
import { ArrowRight, RotateCcw, ScanLine } from "lucide-react";
import { Caption, QuickTag, Screen, TopBar } from "./Ui";
import { desk } from "../../lib/desk3d";
import { tc } from "../../lib/api";
import { TOOL_DISCLAIMER } from "./TokenCoin";
import { sfx } from "../../lib/sound";
import { playVoice } from "../../lib/voice";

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
    <section data-testid="game-over-block" className="endcard endcard-pop lp-full lp-card pointer-events-auto w-full max-h-[55dvh] overflow-hidden !rounded-b-none min-[560px]:!rounded-b-[28px] min-[560px]:mx-auto min-[560px]:mb-[calc(env(safe-area-inset-bottom,0px)+24px)] min-[560px]:w-[min(92vw,580px)] px-4 min-[560px]:px-6 pt-4 pb-[calc(env(safe-area-inset-bottom,0px)+14px)] min-[560px]:pb-5 text-center">
      {result.mode === "quick" && <div className="mb-1 lp-hide"><QuickTag /></div>}
      <p className="font-fred text-[15px] min-[560px]:text-[17px] text-[var(--fg)] m-0" data-testid="tool-headline"><span data-testid="replacement-name" className="text-[var(--accent)]">{who}</span> takes your job in</p>
      <div className="font-fred font-bold leading-none my-1.5 lp-num flex items-baseline justify-center gap-[0.12em]" style={{ fontSize: "clamp(64px, 14vw, 96px)" }}>
        <span data-testid="days-number">{result.days.toLocaleString("en-US")}</span><small className="text-[0.34em] font-semibold text-[var(--accent)]">days</small>
      </div>
      <p className="text-[15px] min-[560px]:text-[17px] text-[var(--muted)] m-0 line-clamp-2" data-testid="result-job-title">{tc(result.job_title)}. Biggest threat: {result.tasks_eaten?.[0] || "you"}.</p>
      {t.length > 1 && (
        <div className="flex gap-2 justify-center flex-wrap mt-3" data-testid="other-tools">
          {t.slice(1, 3).map((x) => <span key={x.name} className="text-[14px] text-[var(--muted)] border border-[rgba(255,244,234,.42)] rounded-full px-2.5 py-1">{x.name}: {x.days.toLocaleString("en-US")} days</span>)}
        </div>
      )}
      <div className="flex gap-2 justify-center flex-nowrap min-[560px]:flex-wrap mt-3" data-testid="reveal-details">
        <button className="pill pill-primary max-[559px]:!px-3.5 max-[559px]:!text-[13px] lp-tight" onClick={() => { sfx.click(); onContinue(); }} data-testid="press-start-continue-button"><span className="hidden min-[560px]:inline lp-hide">Get power-ups</span><span className="min-[560px]:hidden lp-show">Power-ups</span> <ArrowRight size={18} /></button>
        <button className="pill max-[559px]:!px-3.5 max-[559px]:!text-[13px] lp-tight" onClick={() => { sfx.click(); onFullScan(); }} data-testid="scan-my-resume-button"><ScanLine size={16} /> <span className="hidden min-[560px]:inline lp-hide">Scan my resume</span><span className="min-[560px]:hidden lp-show">Resume</span></button>
        <button className="pill !px-0 w-12 min-[560px]:w-auto min-[560px]:!px-5 lp-icon" onClick={onReplay} aria-label="Watch again" data-testid="watch-again-button"><RotateCcw size={16} /> <span className="hidden min-[560px]:inline lp-hide">Watch again</span></button>
      </div>
      <p className="text-[14px] text-[var(--muted)] mt-3 mb-0" data-testid="entertainment-disclaimer"><span data-testid="tools-disclaimer">For fun. Not career advice. Not affiliated with the tools shown.</span></p>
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
    if (done) { desk.setShot("wide", 0.35); desk.talk("bot"); playVoice({ who: "bot", text: "Rounding down. Sorry." }, { robot: true }).then(() => desk.talk(null)); }
  }, [done, playKey, script, setScene]);

  useEffect(() => () => setScene((s) => ({ ...s, script: null })), [setScene]);

  const replay = () => { sfx.click(); setDone(false); setPlayKey((k) => k + 1); };

  return (
    <Screen testid="reveal-screen">
      <TopBar testid="reveal-hud" extra={window.innerWidth < 640 ? null : <span className="font-fred text-[14px] text-[var(--muted)] hidden sm:inline" data-testid="reveal-hud-player">{result.initials} · {tc(result.job_title)}</span>} />
      <div className="flex-1" />
      {done && <Caption who="The AI" text="Rounding down. Sorry." testid="result-caption" />}
      {done && <ResultCard result={result} onContinue={onContinue} onReplay={replay} onFullScan={onFullScan} />}
    </Screen>
  );
}
