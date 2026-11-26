import { useEffect, useRef } from "react";
import { BookOpen, Check, Cpu, Wrench } from "lucide-react";
import { desk } from "../../lib/desk3d";

export const RARITY = [["Rare", "#8FE3FF"], ["Epic", "#FF9EC4"], ["Legendary", "#FFB067"]];
const ICONS = [Cpu, BookOpen, Wrench];
const ACRO = ["seo", "sql", "api", "crm", "ux", "ui", "ai", "llm", "gpt", "kpi", "roi", "b2b", "saas", "cad", "3d"];
const SMALL = ["a", "an", "and", "as", "at", "by", "for", "in", "of", "on", "or", "the", "to", "with"];

export const titleCase = (s = "") => {
  if (s !== s.toUpperCase()) return s;
  const seg = (x) => (ACRO.includes(x) ? x.toUpperCase() : x.charAt(0).toUpperCase() + x.slice(1));
  return s.toLowerCase().split(" ").map((w, i) => (i && SMALL.includes(w) ? w : w.split("-").map(seg).join("-"))).join(" ");
};
export const clipWords = (s = "", n) => {
  const w = s.trim().split(/\s+/);
  return w.length > n ? `${w.slice(0, n).join(" ").replace(/[,.;:]$/, "")}…` : s;
};
export const shortName = (s) => {
  const w = titleCase(s).split(" ");
  let out = w[0];
  for (const x of w.slice(1)) { if ((out + " " + x).length > 22) break; out += ` ${x}`; }
  const parts = out.split(" ");
  while (parts.length > 1 && SMALL.includes(parts[parts.length - 1].toLowerCase())) parts.pop();
  return parts.join(" ");
};

const Head = ({ i, name, col, picked }) => (
  <div className="flex items-center gap-2 flex-wrap">
    <span className="font-fred font-semibold text-[12px] uppercase tracking-wide rounded-full px-2.5 py-0.5" style={{ background: col, color: "#1E1830" }} data-testid={`powerup-rarity-${i}`}>{name}</span>
    {picked && (
      <span className="font-fred font-semibold text-[12px] rounded-full px-2.5 py-0.5 bg-[var(--mint)] text-[#0E2A20] inline-flex items-center gap-1" data-testid={`powerup-equipped-${i}`}>
        Equipped <Check size={13} />
      </span>
    )}
  </div>
);

const PowerCard = ({ p, i, picked, onTap }) => {
  const [name, col] = RARITY[i % 3];
  const Icon = ICONS[i % 3];
  const hover = (v) => desk.hoverItem(v ? i : null);
  return (
    <button
      data-testid={`powerup-card-${i}`}
      aria-pressed={picked}
      aria-label={`${name} power-up: ${titleCase(p.skill)}, plus ${p.days_bonus} days`}
      onClick={() => onTap(i)}
      onMouseEnter={() => hover(true)} onMouseLeave={() => hover(false)} onFocus={() => hover(true)} onBlur={() => hover(false)}
      className="pcard ring-focus relative snap-center shrink-0 w-[78%] sm:w-[46%] md:w-auto rounded-[22px] text-left p-3.5 flex flex-col justify-start gap-1.5"
      style={{ background: picked ? `${col}14` : "rgba(255,244,234,.05)", border: `2px solid ${col}${picked ? "" : "66"}`, boxShadow: picked ? `0 10px 28px -14px ${col}` : "none" }}
    >
      <Head i={i} name={name} col={col} picked={picked} />
      <span className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 mt-0.5" style={{ background: `${col}26`, color: col, boxShadow: `0 0 22px -6px ${col}` }} data-testid={`powerup-icon-${i}`}><Icon size={26} /></span>
      <span className="font-fred font-semibold text-[24px] leading-[1.12] line-clamp-2" data-testid={`powerup-skill-${i}`}>{titleCase(p.skill)}</span>
      {!picked ? (
        <>
          <span className="font-fred font-semibold text-[18px]" style={{ color: col }} data-testid={`powerup-bonus-${i}`}>+{p.days_bonus} days</span>
          <span className="text-[14px] text-[var(--muted)]" data-testid={`powerup-tap-hint-${i}`}>Tap to equip</span>
        </>
      ) : (
        <div className="flex flex-col gap-1">
          <span className="font-fred font-semibold text-[18px]" style={{ color: col }} data-testid={`powerup-bonus-${i}`}>+{p.days_bonus} days ✓</span>
          <span className="text-[14px] leading-snug" data-testid={`powerup-why-${i}`}>{clipWords(p.why, 12)}</span>
          <span className="text-[14px] leading-snug" data-testid={`powerup-step-${i}`}>
            <b className="font-fred font-semibold" style={{ color: col }}>This week: </b>{clipWords(p.first_step, 14)}
          </span>
        </div>
      )}
    </button>
  );
};

export const PowerUpCards = ({ powerUps, picked, onTap }) => {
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
    <div ref={wrap} className="flex items-stretch gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-4 px-4 pb-1 md:grid md:grid-cols-3 md:overflow-visible md:mx-0 md:px-0" data-testid="powerup-cards">
      {powerUps.map((p, i) => (
        <PowerCard key={i} p={p} i={i} picked={picked.includes(i)} onTap={onTap} />
      ))}
    </div>
  );
};
