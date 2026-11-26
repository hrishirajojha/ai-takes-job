import { useEffect, useRef } from "react";
import { BookOpen, Check, Cpu, Wrench } from "lucide-react";

export const RARITY = [["Rare", "#8FE3FF"], ["Epic", "#FF9EC4"], ["Legendary", "#FFB067"]];
const ICONS = [Cpu, BookOpen, Wrench];

const Head = ({ i, name, col, picked }) => (
  <div className="flex items-center justify-between gap-2">
    <span className="font-fred font-semibold text-[13px] uppercase tracking-wide rounded-full px-2.5 py-0.5" style={{ background: col, color: "#1E1830" }} data-testid={`powerup-rarity-${i}`}>{name}</span>
    {picked && (
      <span className="font-fred font-semibold text-[13px] rounded-full px-2.5 py-0.5 bg-[var(--mint)] text-[#0E2A20] inline-flex items-center gap-1" data-testid={`powerup-equipped-${i}`}>
        Equipped <Check size={14} />
      </span>
    )}
  </div>
);

const PowerCard = ({ p, i, flipped, picked, onTap }) => {
  const [name, col] = RARITY[i % 3];
  const Icon = ICONS[i % 3];
  return (
    <button
      data-testid={`powerup-card-${i}`}
      aria-pressed={flipped}
      aria-label={`${name} power-up: ${p.skill}`}
      onClick={() => onTap(i)}
      className="pcard ring-focus relative snap-center shrink-0 w-[76%] sm:w-[46%] md:w-auto min-h-[210px] rounded-[24px] text-left p-4 flex flex-col"
      style={{ background: "rgba(255,244,234,.05)", border: `2px solid ${col}66`, boxShadow: picked ? `0 0 0 2px ${col}, 0 12px 30px -14px ${col}` : "none" }}
    >
      <div key={flipped ? "b" : "f"} className="flip flex flex-col gap-2 flex-1">
        <Head i={i} name={name} col={col} picked={picked} />
        {!flipped ? (
          <>
            <span className="bob w-12 h-12 rounded-2xl flex items-center justify-center mt-1" style={{ background: `${col}26`, color: col, boxShadow: `0 0 22px -6px ${col}` }}><Icon size={26} /></span>
            <span className="font-fred font-semibold text-[20px] leading-tight" data-testid={`powerup-skill-${i}`}>{p.skill}</span>
            <span className="font-fred font-semibold text-[18px] text-[var(--accent)]" data-testid={`powerup-bonus-${i}`}>+{p.days_bonus} days</span>
            <span className="text-[14px] text-[var(--muted)] mt-auto">{picked ? "Tap to flip" : "Tap to equip"}</span>
          </>
        ) : (
          <>
            <span className="text-[16px] leading-snug" data-testid={`powerup-why-${i}`}>{p.why}</span>
            <span className="font-fred font-semibold text-[14px] mt-1" style={{ color: col }}>This week:</span>
            <span className="text-[16px] leading-snug" data-testid={`powerup-step-${i}`}>{p.first_step}</span>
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
      if (!["ArrowLeft", "ArrowRight"].includes(e.key) || !wrap.current?.contains(document.activeElement)) return;
      const btns = [...wrap.current.querySelectorAll("button")];
      const cur = btns.indexOf(document.activeElement);
      const next = btns[(cur + (e.key === "ArrowLeft" ? -1 : 1) + btns.length) % btns.length];
      e.preventDefault();
      next?.focus();
      next?.scrollIntoView({ block: "nearest", inline: "center" });
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  return (
    <div ref={wrap} className="flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-5 px-5 pb-1 md:grid md:grid-cols-3 md:overflow-visible md:mx-0 md:px-0" data-testid="powerup-cards">
      {powerUps.map((p, i) => (
        <PowerCard key={i} p={p} i={i} flipped={flipped.includes(i)} picked={picked.includes(i)} onTap={onTap} />
      ))}
    </div>
  );
};
