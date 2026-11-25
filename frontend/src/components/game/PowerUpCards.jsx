import { useEffect, useRef } from "react";
import { ICONS, ICON_COL } from "../../lib/sprites";

export const ItemIcon = ({ i, size = 32 }) => (
  <svg width={size} height={size} viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true">
    {Object.keys(ICONS[i % 3]).map((k) => <path key={k} d={ICONS[i % 3][k]} fill={ICON_COL[k]} />)}
  </svg>
);

export const RARITY = [["RARE", "#29ADFF"], ["EPIC", "#FF77A8"], ["LEGENDARY", "#FFA300"]];

const PowerCard = ({ p, i, flipped, picked, onTap }) => {
  const iconRef = useRef(null);
  const [name, col] = RARITY[i % 3];
  return (
    <button
      data-testid={`powerup-card-${i}`}
      aria-pressed={flipped}
      aria-label={`${name} power-up: ${p.skill}`}
      onClick={() => onTap(i, iconRef.current?.getBoundingClientRect())}
      className="pcard relative snap-center shrink-0 w-[78%] sm:w-[46%] md:w-auto h-[300px] bg-black border-4 text-center"
      style={{ borderColor: col, "--rc": col, boxShadow: `6px 6px 0 ${col}` }}
    >
      <div key={flipped ? "b" : "f"} className="pixflip h-full overflow-hidden px-4 py-3 flex flex-col items-center justify-center gap-2 [&>*]:shrink-0">
        {!flipped ? (
          <>
            <span className="font-ps text-[13px] text-black px-2.5 py-1 mb-1" style={{ background: col }} data-testid={`powerup-rarity-${i}`}>{name}</span>
            <span ref={iconRef} className="bob" style={{ filter: `drop-shadow(0 0 10px ${col})` }}><ItemIcon i={i} size={96} /></span>
            <span className="text-[32px] leading-[1.02]" data-testid={`powerup-skill-${i}`}>{p.skill}</span>
            <span className="font-ps text-[16px] text-[#FFEC27] glow-y" data-testid={`powerup-bonus-${i}`}>+{p.days_bonus} DAYS</span>
            <span className="text-[22px] text-[#C2C3C7] leading-none">{picked ? "TAP TO FLIP" : "TAP TO EQUIP"}</span>
          </>
        ) : (
          <>
            <span className="text-[22px] md:text-[26px] leading-[1.05]" data-testid={`powerup-why-${i}`}>{p.why}</span>
            <span className="font-ps text-[13px]" style={{ color: col }}>THIS WEEK:</span>
            <span className="text-[22px] md:text-[26px] leading-[1.05]" data-testid={`powerup-step-${i}`}>{p.first_step}</span>
          </>
        )}
      </div>
      {picked && (
        <span className="absolute -top-4 -right-3 z-10 font-ps text-[13px] text-[#00E436] border-[3px] border-[#00E436] bg-black px-2 py-1.5 rotate-6" data-testid={`powerup-equipped-${i}`}>EQUIPPED ✓</span>
      )}
    </button>
  );
};

export const PowerUpCards = ({ powerUps, flipped, picked, onTap }) => {
  const wrap = useRef(null);
  useEffect(() => {
    const h = (e) => {
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
      const btns = [...(wrap.current?.querySelectorAll("button") || [])];
      const cur = btns.indexOf(document.activeElement);
      const d = e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1;
      const next = btns[(cur + d + btns.length) % btns.length] || btns[0];
      e.preventDefault();
      next?.focus();
      next?.scrollIntoView({ block: "nearest", inline: "center" });
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  return (
    <div ref={wrap} className="flex gap-5 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-4 px-4 pt-5 pb-3 md:grid md:grid-cols-3 md:overflow-visible md:mx-0 md:px-0" data-testid="powerup-cards">
      {powerUps.map((p, i) => (
        <PowerCard key={i} p={p} i={i} flipped={flipped.includes(i)} picked={picked.includes(i)} onTap={onTap} />
      ))}
    </div>
  );
};
