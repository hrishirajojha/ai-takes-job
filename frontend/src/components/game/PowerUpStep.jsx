import { useEffect, useRef, useState } from "react";
import { Worker, Heart, Hearts, OneUpIcon } from "./Sprites";
import { ItemIcon, PowerUpCards } from "./PowerUpCards";
import { useReducedMotion } from "../../lib/hooks";
import { sfx } from "../../lib/sound";

const Flyer = ({ f, onLand }) => {
  const ref = useRef(null);
  useEffect(() => {
    const a = ref.current.animate(
      [{ transform: "translate(-50%, -50%) scale(1)" }, { transform: `translate(calc(-50% + ${f.x1 - f.x0}px), calc(-50% + ${f.y1 - f.y0}px)) scale(.6)` }],
      { duration: 700, easing: "steps(10)", fill: "forwards" },
    );
    a.onfinish = onLand;
    return () => a.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div ref={ref} className="fixed z-50 pointer-events-none" style={{ left: f.x0, top: f.y0 }} data-testid="flying-item-icon">
      <ItemIcon i={f.i} size={40} />
    </div>
  );
};

const SkillStrip = ({ skills }) => (
  <div className="flex flex-wrap justify-center items-center gap-x-5 gap-y-2" data-testid="ai-cant-eat-strip">
    <span className="font-ps text-[13px] text-[#00E436]">AI CAN'T EAT:</span>
    {skills.map((s, i) => (
      <span key={i} className="flex items-center gap-2 text-[24px] leading-none" data-testid={`human-skill-${i}`}>
        <Heart size={18} /> {s}
      </span>
    ))}
  </div>
);

export const PowerUpStep = ({ result, powerUps, picked, setPicked, total, onNext, onFullScan }) => {
  const reduced = useReducedMotion();
  const [flipped, setFlipped] = useState([]);
  const [flyer, setFlyer] = useState(null);
  const [pops, setPops] = useState([]);
  const spriteRef = useRef(null);

  const land = (i) => {
    setFlyer(null);
    setPicked((p) => (p.includes(i) ? p : [...p, i]));
    sfx.levelup();
    const id = Date.now();
    setPops((p) => [...p, { id, txt: `+${powerUps[i].days_bonus} DAYS` }]);
    setTimeout(() => setPops((p) => p.filter((x) => x.id !== id)), 1000);
  };

  const tap = (i, rect) => {
    sfx.click();
    setFlipped((f) => (f.includes(i) ? f.filter((x) => x !== i) : [...f, i]));
    if (picked.includes(i) || flyer) return;
    const s = spriteRef.current?.getBoundingClientRect();
    if (reduced || !rect || !s) return land(i);
    setFlyer({ i, x0: rect.left + rect.width / 2, y0: rect.top + rect.height / 2, x1: s.left + s.width / 2, y1: s.top + s.height / 2 });
  };

  return (
    <div className="flex flex-col gap-7 md:gap-9" data-testid="powerup-step">
      <h2 className="font-ps text-[18px] md:text-[26px] text-[#00E436] glow-g text-center">PICK A POWER-UP</h2>
      <PowerUpCards powerUps={powerUps} flipped={flipped} picked={picked} onTap={tap} />
      <a
        href="https://emergent.sh"
        target="_blank"
        rel="noreferrer"
        onClick={sfx.click}
        data-testid="build-with-ai-banner"
        className="w-full bg-[#00E436] text-black px-5 py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-[#FFEC27]"
        style={{ boxShadow: "6px 6px 0 #1D2B53" }}
      >
        <span className="flex items-center gap-4 flex-1 basis-[240px] min-w-0">
          <OneUpIcon />
          <span className="flex flex-wrap items-baseline gap-x-3">
            <span className="font-ps text-[13px] md:text-[16px]">1UP: BUILD WITH AI</span>
            <span className="text-[26px] leading-none">— make your first app on Emergent</span>
          </span>
        </span>
        <span className="flex items-center gap-4 shrink-0 ml-auto">
          <span className="font-ps text-[13px] md:text-[16px] whitespace-nowrap" data-testid="build-with-ai-stat">+∞ DAYS</span>
          <span className="font-ps text-[16px]">▶</span>
        </span>
      </a>

      <div className="flex flex-col items-center gap-4 pt-2">
        <div className="mb-8"><SkillStrip skills={result.human_skills} /></div>
        <div className="relative flex items-end gap-4">
          <div ref={spriteRef} data-testid="powerup-player-sprite"><Worker size={72} /></div>
          <Hearts filled={picked.length} size={24} testid="powerup-hearts" />
          {pops.map((p) => (
            <span key={p.id} className="floatup absolute left-1/2 -top-6 font-ps text-[13px] text-[#FFEC27] glow-y whitespace-nowrap" data-testid="plus-days-pop">{p.txt}</span>
          ))}
        </div>
        <div className="w-full h-[10px] bg-[#AB5236]" />
        {picked.length === powerUps.length && (
          <span className="font-ps text-[14px] md:text-[20px] text-[#FFEC27] glow-y text-center leading-relaxed blink-3" data-testid="max-level-banner">
            MAX LEVEL! NEW SCORE: {total.toLocaleString("en-US")} DAYS
          </span>
        )}
        <button className="btn btn-y mt-2" onClick={() => { sfx.click(); onNext(); }} data-testid="powerups-next-button">NEXT ▶</button>
        {result.mode === "quick" && (
          <button className="btn btn-b mt-2 text-center" onClick={() => { sfx.click(); onFullScan(); }} data-testid="personal-roast-full-scan-button">WANT A PERSONAL ROAST? FULL SCAN ▶</button>
        )}
      </div>
      {flyer && <Flyer f={flyer} onLand={() => land(flyer.i)} />}
    </div>
  );
};
