import { useEffect, useRef } from "react";
import { ICONS, ICON_COL } from "../../lib/sprites";

export const ItemIcon = ({ i, size = 32 }) => (
  <svg width={size} height={size} viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true">
    {Object.keys(ICONS[i % 3]).map((k) => <path key={k} d={ICONS[i % 3][k]} fill={ICON_COL[k]} />)}
  </svg>
);

const PowerCard = ({ p, i, flipped, picked, onTap }) => {
  const iconRef = useRef(null);
  return (
    <button
      data-testid={`powerup-card-${i}`}
      aria-pressed={flipped}
      onClick={() => onTap(i, iconRef.current?.getBoundingClientRect())}
      className="snap-center shrink-0 w-[78%] sm:w-[46%] md:w-auto min-h-[240px] text-left focus-visible:outline focus-visible:outline-4 focus-visible:outline-[#FFF1E8]"
      style={{ boxShadow: `6px 6px 0 ${picked ? "#00E436" : "#2A2A35"}` }}
    >
      <div key={flipped ? "b" : "f"} className={`pixflip h-full min-h-[240px] p-5 flex flex-col gap-4 ${flipped ? "bg-[#FFEC27] text-black" : "bg-[#1D2B53]"}`}>
        {!flipped ? (
          <>
            <div className="flex justify-between items-start">
              <span ref={iconRef}><ItemIcon i={i} /></span>
              {picked && <span className="font-ps text-[13px] text-[#00E436]" data-testid={`powerup-card-picked-${i}`}>+1</span>}
            </div>
            <span className="text-[32px] leading-[1.02] mt-auto" data-testid={`powerup-skill-${i}`}>{p.skill}</span>
          </>
        ) : (
          <>
            <span className="text-[26px] leading-[1.05]" data-testid={`powerup-why-${i}`}>{p.why}</span>
            <span className="font-ps text-[13px] mt-auto">THIS WEEK:</span>
            <span className="text-[26px] leading-[1.05]" data-testid={`powerup-step-${i}`}>{p.first_step}</span>
          </>
        )}
      </div>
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
    <div ref={wrap} className="flex gap-5 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-4 px-4 pb-3 md:grid md:grid-cols-3 md:overflow-visible md:mx-0 md:px-0" data-testid="powerup-cards">
      {powerUps.map((p, i) => (
        <PowerCard key={i} p={p} i={i} flipped={flipped.includes(i)} picked={picked.includes(i)} onTap={onTap} />
      ))}
    </div>
  );
};
