import { useEffect, useRef, useState } from "react";
import { BookOpen, Check, Cpu, Wrench } from "lucide-react";
import { desk } from "../../lib/desk3d";

export const RARITY = [["Rare", "#8FE3FF"], ["Epic", "#FF9EC4"], ["Legendary", "#FFB067"]];
const ICONS = [Cpu, BookOpen, Wrench];
const ACRO = ["erp", "bi", "hr", "pr", "qa", "ar", "vr", "seo", "sql", "api", "crm", "ux", "ui", "ai", "llm", "gpt", "kpi", "roi", "b2b", "saas", "cad", "3d"];
const SMALL = ["a", "an", "and", "as", "at", "by", "for", "in", "of", "on", "or", "the", "to", "with"];

export const titleCase = (s = "") => {
  if (s !== s.toUpperCase()) return s;
  const seg = (x) => (ACRO.includes(x) ? x.toUpperCase() : x.charAt(0).toUpperCase() + x.slice(1));
  return s.toLowerCase().split(" ").map((w, i) => (i && SMALL.includes(w) ? w : w.split("-").map(seg).join("-"))).join(" ");
};
export const clipWords = (s = "", n, dots = true) => {
  const w = s.trim().split(/\s+/);
  return w.length > n ? `${w.slice(0, n).join(" ").replace(/[,.;:]$/, "")}${dots ? "…" : ""}` : s;
};
export const shortName = (s) => {
  const w = titleCase(s).split(" ");
  let out = w[0];
  for (const x of w.slice(1)) { if ((out + " " + x).length > 22) break; out += ` ${x}`; }
  const parts = out.split(" ");
  while (parts.length > 1 && SMALL.includes(parts[parts.length - 1].toLowerCase())) parts.pop();
  return parts.join(" ");
};

const PowerCard = ({ p, i, picked, onTap, onPeek }) => {
  const [name, col] = RARITY[i % 3];
  const Icon = ICONS[i % 3];
  const hover = (v) => { desk.hoverItem(v ? i : null); onPeek(v ? i : null); };
  return (
    <button
      data-testid={`powerup-card-${i}`}
      aria-pressed={picked}
      aria-label={`${name} power-up: ${titleCase(p.skill)}, plus ${p.days_bonus} days. ${p.why}`}
      onClick={() => { onTap(i); onPeek(i, true); }}
      onMouseEnter={() => hover(true)} onMouseLeave={() => hover(false)} onFocus={() => hover(true)} onBlur={() => hover(false)}
      className="pcard ring-focus relative snap-center shrink-0 w-full min-[560px]:w-auto max-h-[150px] rounded-[20px] text-left p-[14px] flex flex-col justify-start gap-1.5 overflow-hidden"
      style={{ background: picked ? `${col}14` : "rgba(255,244,234,.05)", border: `2px solid ${col}${picked ? "" : "66"}`, boxShadow: picked ? `0 10px 28px -14px ${col}` : "none" }}
    >
      <span className="flex items-center gap-2.5 min-w-0">
        <span className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${col}26`, color: col }} data-testid={`powerup-icon-${i}`}><Icon size={18} /></span>
        <span className="font-fred text-[18px] leading-[1.15] line-clamp-2 min-w-0" data-testid={`powerup-skill-${i}`}>{titleCase(p.skill)}</span>
      </span>
      <span className="flex items-center gap-2 text-[13px] min-[560px]:text-[14px]">
        <span className="font-extrabold" style={{ color: col }} data-testid={`powerup-bonus-${i}`}>+{p.days_bonus} days{picked ? " ✓" : ""}</span>
        <span className="font-fred text-[13px] rounded-full px-2 py-px" style={{ background: col, color: "#1E1830" }} data-testid={`powerup-rarity-${i}`}>{name}</span>
        {picked
          ? <span className="ml-auto inline-flex items-center gap-1 text-[var(--mint)]" data-testid={`powerup-equipped-${i}`}>Equipped <Check size={13} /></span>
          : <span className="ml-auto text-[var(--muted)]" data-testid={`powerup-tap-hint-${i}`}>Tap to equip</span>}
      </span>
      <span className="block truncate text-[13px] min-[560px]:text-[14px] text-[var(--muted)] [@media(max-height:759px)]:hidden" data-testid={`powerup-step-${i}`}>
        <b className="font-extrabold" style={{ color: col }}>This week: </b>{p.first_step}
      </span>
    </button>
  );
};

const Peek = ({ p, i, n }) => (
  <div
    role="tooltip"
    data-testid="powerup-why-popover"
    className="lp-pop fade absolute bottom-[calc(100%+8px)] z-30 pointer-events-none rounded-[16px] px-3.5 py-2.5 text-[13px] min-[560px]:text-[14px] leading-snug bg-[rgba(26,20,38,.95)] border border-[rgba(255,244,234,.16)] shadow-[0_12px_30px_-12px_rgba(0,0,0,.8)] left-0 right-0 min-[560px]:right-auto min-[560px]:w-[calc((100%-24px)/3)]"
    style={{ left: `calc(${i} * ((100% - 24px) / ${n} + 12px))` }}
  >
    <span className="block" data-testid={`powerup-why-${i}`}>{p.why}</span>
    <span className="hidden [@media(max-height:759px)]:block mt-1 text-[var(--muted)]"><b className="text-[var(--accent)]">This week: </b>{p.first_step}</span>
  </div>
);

export const PowerUpCards = ({ powerUps, picked, onTap }) => {
  const wrap = useRef(null);
  const [peek, setPeek] = useState(null);
  const [slide, setSlide] = useState(0);
  const pin = useRef(0);
  const pinned = useRef(false);
  const onPeek = (i, tapped = false) => {
    if (tapped) {
      pinned.current = true; clearTimeout(pin.current);
      pin.current = setTimeout(() => { pinned.current = false; setPeek(null); }, 3500);
      setPeek(i); return;
    }
    if (i === null && pinned.current) return;
    setPeek(i);
  };
  useEffect(() => () => clearTimeout(pin.current), []);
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
  const onScroll = (e) => setSlide(Math.round(e.currentTarget.scrollLeft / (e.currentTarget.clientWidth + 12)));
  const go = (i) => { const el = wrap.current; el?.scrollTo({ left: i * (el.clientWidth + 12), behavior: "smooth" }); };

  return (
    <div className="relative">
      {peek !== null && powerUps[peek] && <Peek p={powerUps[peek]} i={min560() && window.innerHeight > 500 ? peek : 0} n={powerUps.length} />}
      <div ref={wrap} onScroll={onScroll} className="lp-carousel flex items-stretch gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar min-[560px]:grid min-[560px]:grid-cols-3 min-[560px]:overflow-visible" data-testid="powerup-cards">
        {powerUps.map((p, i) => (
          <PowerCard key={i} p={p} i={i} picked={picked.includes(i)} onTap={onTap} onPeek={onPeek} />
        ))}
      </div>
      <div className="flex justify-center gap-2 mt-2 min-[560px]:hidden lp-flex" data-testid="powerup-dots">
        {powerUps.map((_, i) => (
          <button key={i} aria-label={`Show power-up ${i + 1}`} onClick={() => go(i)} className="w-6 h-4 flex items-center justify-center" data-testid={`powerup-dot-${i}`}>
            <span className={`block rounded-full transition-[width,background-color] ${slide === i ? "w-4 bg-[var(--accent)]" : "w-2 bg-[rgba(255,244,234,.35)]"} h-2`} />
          </button>
        ))}
      </div>
    </div>
  );
};

const min560 = () => window.innerWidth >= 560;
