import { useEffect, useRef, useState } from "react";
import { ArrowRight, Heart, ScanLine } from "lucide-react";
import { Caption, Hearts, QuickTag, frame } from "./Ui";
import { PowerUpCards, shortName } from "./PowerUpCards";
import { desk } from "../../lib/desk3d";
import { sfx } from "../../lib/sound";

const SkillStrip = ({ skills }) => (
  <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-0" data-testid="ai-cant-eat-strip">
    <span className="font-fred font-semibold text-[14px] text-[var(--mint)] mr-1">AI can't eat:</span>
    {skills.map((s, i) => (
      <span key={i} className="inline-flex items-center gap-1 rounded-full bg-[rgba(255,127,176,.12)] px-2.5 py-0.5 text-[13px]" data-testid={`human-skill-${i}`}>
        <Heart size={12} className="text-[#FF7FB0] fill-[#FF7FB0]" /> {s}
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
    className="ring-focus rounded-[18px] px-3 py-2 flex items-center gap-3 justify-between transition-transform hover:-translate-y-0.5 md:w-[400px] shrink-0"
    style={{ background: "#7CE0B5", color: "#0E2A20" }}
  >
    <span className="flex items-center gap-2.5 flex-1 min-w-0">
      <span data-testid="oneup-icon" className="w-10 h-10 rounded-xl bg-[#0E2A20] flex flex-col items-center justify-center shrink-0">
        <Heart size={16} className="text-[#FF7FB0] fill-[#FF7FB0]" />
        <span className="font-fred font-semibold text-[13px] text-[#7CE0B5] leading-none mt-0.5">1UP</span>
      </span>
      <span className="flex flex-col min-w-0">
        <span className="font-fred font-semibold text-[16px] leading-tight">Build with AI</span>
        <span className="text-[13px] leading-snug">Don't compete with it. Make your first app on Emergent.</span>
      </span>
    </span>
    <span className="flex items-center gap-1.5 font-fred font-semibold text-[16px] shrink-0">
      <span data-testid="build-with-ai-stat">+∞ days</span><ArrowRight size={18} />
    </span>
  </a>
);

export const PowerUpStep = ({ result, powerUps, picked, setPicked, total, onNext, onFullScan }) => {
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
    Promise.race([desk.equip(i), new Promise((r) => setTimeout(r, 1200))]).then(() => { flying.current.delete(i); land(i); });
  };
  const tap = (i) => { sfx.click(); equip(i); };
  const tapItem = tap;
  const tapItemRef = useRef(tapItem);
  tapItemRef.current = tapItem;

  useEffect(() => {
    desk.setMode("idle"); desk.slump(false); desk.clearTools(true); desk.clearPaper(); frame("items", 1.15, 1.9); desk.talk("bot");
    desk.setItemLabels(powerUps.map((p) => shortName(p.skill)));
    desk.showItems(pickedRef.current);
    desk.setHandlers({ onTap: null, onItem: (i) => tapItemRef.current(i) });
    const t = setTimeout(() => desk.talk(null), 1800);
    return () => { clearTimeout(t); desk.setHandlers({ onItem: null }); desk.hoverItem(null); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <Caption small who={result.replacement_name} text={maxed ? `Max level. New score: ${total.toLocaleString("en-US")} days.` : "Here. Take these before I change my mind."} testid="powerup-caption" />
      <section className="glass pointer-events-auto rise fixed z-20 bottom-0 inset-x-0 md:inset-x-6 md:mx-auto md:max-w-[1080px] max-h-[55dvh] md:max-h-[45dvh] overflow-y-auto no-scrollbar !rounded-b-none !rounded-t-[28px] px-4 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)+14px)] md:px-6 flex flex-col gap-3 [&>*]:shrink-0" data-testid="powerup-step">
        <div className="flex items-center gap-3 flex-wrap md:pr-[340px] min-h-[44px]">
          <h2 className="font-fred font-semibold text-[20px] md:text-[22px]">Pick a power-up</h2>
          <Hearts filled={picked.length} size={20} testid="powerup-hearts" />
          {result.mode === "quick" && <QuickTag />}
        </div>
          <div className="order-last sticky bottom-0 -mx-4 px-4 py-2 -mb-2 bg-[#1A1428] md:bg-transparent md:mx-0 md:px-0 md:py-0 md:mb-0 md:order-none md:absolute md:top-3 md:bottom-auto md:right-6 flex items-center gap-2 flex-wrap z-10">
            {result.mode === "quick" && (
              <button className="pill !min-h-[44px] !px-4 text-[14px]" onClick={() => { sfx.click(); onFullScan(); }} data-testid="personal-roast-full-scan-button"><ScanLine size={15} /> Personal roast</button>
            )}
            <button className="pill pill-primary !min-h-[44px]" onClick={() => { sfx.click(); onNext(); }} data-testid="powerups-next-button">Share my result <ArrowRight size={18} /></button>
          </div>
        {maxed && (
          <div data-testid="max-level-banner" className="fade rounded-[16px] bg-[rgba(255,176,103,.14)] border border-[var(--accent)] px-3 py-1.5 font-extrabold text-[17px] text-[var(--accent)] text-center">
            Max level! New score: {total.toLocaleString("en-US")} days
          </div>
        )}
        <PowerUpCards powerUps={powerUps} picked={picked} onTap={tap} />
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <SkillStrip skills={result.human_skills} />
          <BuildBanner />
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
