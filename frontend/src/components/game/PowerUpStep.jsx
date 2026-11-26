import { useEffect, useRef, useState } from "react";
import { ArrowRight, Heart, ScanLine } from "lucide-react";
import { Caption, Hearts, frame } from "./Ui";
import { PowerUpCards } from "./PowerUpCards";
import { desk } from "../../lib/desk3d";
import { sfx } from "../../lib/sound";

const SkillStrip = ({ skills }) => (
  <div className="flex flex-wrap items-center gap-2" data-testid="ai-cant-eat-strip">
    <span className="font-fred font-semibold text-[15px] text-[var(--mint)] mr-1">AI can't eat:</span>
    {skills.map((s, i) => (
      <span key={i} className="inline-flex items-center gap-1.5 rounded-full bg-[rgba(255,127,176,.12)] px-3 py-1 text-[15px]" data-testid={`human-skill-${i}`}>
        <Heart size={14} className="text-[#FF7FB0] fill-[#FF7FB0]" /> {s}
      </span>
    ))}
  </div>
);

const BuildBanner = () => (
  <a
    href="https://emergent.sh"
    target="_blank"
    rel="noreferrer"
    onClick={sfx.click}
    data-testid="build-with-ai-banner"
    className="ring-focus rounded-[20px] px-4 py-3.5 flex flex-wrap items-center gap-3 justify-between transition-transform hover:-translate-y-0.5"
    style={{ background: "#7CE0B5", color: "#0E2A20" }}
  >
    <span className="flex items-center gap-3 flex-1 basis-[220px] min-w-0">
      <span data-testid="oneup-icon" className="w-12 h-12 rounded-2xl bg-[#0E2A20] flex flex-col items-center justify-center shrink-0">
        <Heart size={20} className="text-[#FF7FB0] fill-[#FF7FB0]" />
        <span className="font-fred font-semibold text-[11px] text-[#7CE0B5] leading-none mt-0.5">1UP</span>
      </span>
      <span className="flex flex-col">
        <span className="font-fred font-semibold text-[18px] leading-tight">Build with AI</span>
        <span className="text-[15px] leading-snug">Don't compete with AI. Build with it. Make your first app on Emergent.</span>
      </span>
    </span>
    <span className="flex items-center gap-2 font-fred font-semibold text-[18px] ml-auto">
      <span data-testid="build-with-ai-stat">+∞ days</span><ArrowRight size={20} />
    </span>
  </a>
);

export const PowerUpStep = ({ result, powerUps, picked, setPicked, total, onNext, onFullScan }) => {
  const [flipped, setFlipped] = useState([]);
  const [pops, setPops] = useState([]);
  const flying = useRef(new Set());
  const pickedRef = useRef(picked);
  pickedRef.current = picked;
  const maxed = picked.length === powerUps.length;

  const land = (i) => {
    setPicked((p) => (p.includes(i) ? p : [...p, i]));
    sfx.levelup();
    const pos = desk.screenPos("you") || { x: window.innerWidth / 2, y: window.innerHeight * 0.35 };
    const id = `${Date.now()}-${i}`;
    setPops((p) => [...p, { id, x: pos.x, y: pos.y, txt: `+${powerUps[i].days_bonus} days` }]);
    setTimeout(() => setPops((p) => p.filter((x) => x.id !== id)), 1100);
  };
  const equip = (i) => {
    if (pickedRef.current.includes(i) || flying.current.has(i)) return;
    flying.current.add(i);
    Promise.resolve(desk.equip(i)).then(() => { flying.current.delete(i); land(i); });
  };
  const tap = (i) => { sfx.click(); setFlipped((f) => (f.includes(i) ? f.filter((x) => x !== i) : [...f, i])); equip(i); };
  const tapItem = (i) => { sfx.click(); setFlipped((f) => (f.includes(i) ? f : [...f, i])); equip(i); };
  const tapItemRef = useRef(tapItem);
  tapItemRef.current = tapItem;

  useEffect(() => {
    desk.setMode("idle"); desk.slump(false); desk.clearTools(true); desk.clearPaper(); frame("items", 0.3, 0.55); desk.talk("bot");
    desk.showItems(pickedRef.current);
    desk.setHandlers({ onTap: null, onItem: (i) => tapItemRef.current(i) });
    const t = setTimeout(() => desk.talk(null), 1800);
    return () => { clearTimeout(t); desk.setHandlers({ onItem: null }); };
  }, []);

  return (
    <>
      <Caption who={result.replacement_name} text={maxed ? `Max level. New score: ${total.toLocaleString("en-US")} days.` : "Here. Take these before I change my mind."} testid="powerup-caption" />
      <div className="flex-1 min-h-[40vh] md:min-h-[38vh]" />
      <section className="glass pointer-events-auto rise mx-3 mb-4 md:mx-auto md:w-[min(1040px,calc(100%-64px))] p-5 md:p-7 flex flex-col gap-5" data-testid="powerup-step">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="font-fred font-semibold text-[24px] md:text-[26px]">Pick a power-up</h2>
          <Hearts filled={picked.length} size={22} testid="powerup-hearts" />
        </div>
        <PowerUpCards powerUps={powerUps} flipped={flipped} picked={picked} onTap={tap} />
        {maxed && (
          <div data-testid="max-level-banner" className="fade rounded-[18px] bg-[rgba(255,176,103,.14)] border border-[var(--accent)] px-4 py-3 font-fred font-semibold text-[20px] text-[var(--accent)] text-center">
            Max level! New score: {total.toLocaleString("en-US")} days
          </div>
        )}
        <SkillStrip skills={result.human_skills} />
        <BuildBanner />
        <div className="flex flex-wrap gap-3">
          <button className="pill pill-primary" onClick={() => { sfx.click(); onNext(); }} data-testid="powerups-next-button">Share my result <ArrowRight size={18} /></button>
          {result.mode === "quick" && (
            <button className="pill" onClick={() => { sfx.click(); onFullScan(); }} data-testid="personal-roast-full-scan-button"><ScanLine size={16} /> Want a personal roast? Full scan</button>
          )}
        </div>
      </section>
      {pops.map((p) => (
        <span key={p.id} className="floatup fixed z-30 pointer-events-none font-fred font-bold text-[26px] text-[var(--accent)] drop-shadow-[0_2px_10px_rgba(0,0,0,.6)] whitespace-nowrap" style={{ left: p.x, top: p.y }} data-testid="plus-days-pop">
          {p.txt}
        </span>
      ))}
    </>
  );
};
