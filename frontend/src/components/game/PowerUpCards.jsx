import { useEffect, useLayoutEffect, useRef } from "react";
import { BookOpen, Check, Clock, Cpu, Heart, Star, Wrench } from "lucide-react";
import { CountUp } from "./Ui";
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
// First n words with no dangling connector or possessive at the end ("Judgment calls on" -> "Judgment calls").
export const tidyWords = (x = "", n = 3) => {
  const w = x.trim().split(/\s+/).slice(0, n);
  while (w.length > 1 && (SMALL.includes(w[w.length - 1].toLowerCase()) || /^(from|into|your|their|its)$/i.test(w[w.length - 1]) || /['’]s$/i.test(w[w.length - 1]))) w.pop();
  return w.join(" ");
};
export const shortName = (s) => {
  const w = titleCase(s).split(" ");
  let out = w[0];
  for (const x of w.slice(1)) { if ((out + " " + x).length > 22) break; out += ` ${x}`; }
  const parts = out.split(" ");
  while (parts.length > 1 && SMALL.includes(parts[parts.length - 1].toLowerCase())) parts.pop();
  return parts.join(" ");
};
const tileName = (s) => {
  const parts = titleCase(s).split(" ");
  while (parts.length > 1 && (SMALL.includes(parts[parts.length - 1].toLowerCase()) || /['’]s$/i.test(parts[parts.length - 1]))) parts.pop();
  return parts.join(" ");
};

// Shrinks the tile name (min 11px, 2 lines) until it fits with no word cut.
const FitName = ({ text, testid }) => {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.fontSize = ""; el.style.letterSpacing = ""; el.style.textTransform = "";
      const lh = () => parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.2;
      const lines = 2;
      const over = () => el.scrollHeight > lh() * lines + 1 || el.scrollWidth > el.clientWidth + 1;
      let fs = parseFloat(getComputedStyle(el).fontSize);
      if (over()) el.style.letterSpacing = "0em";
      while (over() && fs > 12) { fs -= 0.5; el.style.fontSize = `${fs}px`; }
      // Mixed case is narrower than caps, so it's the last step before the smallest size.
      if (over()) el.style.textTransform = "none";
      while (over() && fs > 11) { fs -= 0.5; el.style.fontSize = `${fs}px`; }
    };
    fit();
    document.fonts?.ready.then(fit);
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [text]);
  return <span ref={ref} className="font-fred text-[15px] min-[560px]:text-[16px] leading-tight w-full [overflow-wrap:normal] [hyphens:manual]" data-testid={testid}>{text}</span>;
};

// Item icon on a rarity-coloured rounded square, matching the scene's chip / book / wrench.
const ItemIcon = ({ i, col, picked }) => {
  const Icon = ICONS[i % 3];
  return (
    <span className="pu-face pu-bob relative shrink-0 rounded-[22px] flex items-center justify-center" data-testid={`powerup-icon-${i}`}
      style={{ background: `radial-gradient(circle at 32% 28%, #fff8 0%, ${col} 40%, ${col}aa 100%)`, boxShadow: `0 0 28px -4px ${col}, inset 0 -8px 14px rgba(0,0,0,.25), inset 0 3px 6px rgba(255,255,255,.35)`, color: "#1E1830", animationDelay: `${i * 0.5}s` }}>
      <Icon className="pu-glyph" strokeWidth={2.2} />
      {picked && (
        <span className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-[var(--mint)] text-[#0E2A20] flex items-center justify-center shadow-[0_2px_8px_rgba(0,0,0,.5)] ring-2 ring-[#1E1830]" data-testid={`powerup-equipped-${i}`}>
          <Check size={17} strokeWidth={3.4} />
        </span>
      )}
    </span>
  );
};

const Stars = ({ n, col }) => (
  <span className="inline-flex gap-0.5" aria-label={`${n} star`}>{[0, 1, 2].map((k) => <Star key={k} size={14} strokeWidth={2.2} style={{ color: col, fill: k < n ? col : "none", opacity: k < n ? 1 : 0.3 }} />)}</span>
);

const Tile = ({ p, i, picked, onTap, un }) => {
  const [name, col] = RARITY[i % 3];
  const Icon = ICONS[i % 3];
  const hover = (v) => desk.hoverItem(v ? i : null);
  const pct = un ? 100 / 3 : Math.min(100, (p.days_bonus / 400) * 100);
  return (
    <button
      data-testid={`powerup-card-${i}`}
      data-picked={picked ? "true" : "false"}
      aria-pressed={picked}
      aria-label={`${name} power-up: ${titleCase(p.skill)}, ${un ? "plus one hireability" : `plus ${p.days_bonus} days`}. ${p.why}`}
      title={p.why}
      onClick={() => onTap(i)}
      onMouseEnter={() => hover(true)} onMouseLeave={() => hover(false)} onFocus={() => hover(true)} onBlur={() => hover(false)}
      className="pu-tile ring-focus relative shrink-0 snap-center w-[84%] min-[560px]:w-auto rounded-[22px] p-3 flex flex-col min-[560px]:grid min-[560px]:grid-cols-[40%_60%] items-center gap-2 min-[560px]:gap-0 text-center min-[560px]:text-left overflow-hidden"
      style={{ "--glow": `${col}aa`, backgroundColor: picked ? `${col}1a` : "rgba(255,244,234,.04)", backgroundImage: `repeating-linear-gradient(135deg, ${col}0f 0 10px, transparent 10px 22px)`, border: `2px solid ${col}${picked ? "" : "88"}`, boxShadow: `0 0 18px -8px ${col}` }}
    >
      <Icon aria-hidden="true" className="absolute -right-6 -bottom-7 w-[120px] h-[120px] pointer-events-none" style={{ color: col, opacity: 0.08 }} strokeWidth={1.6} />
      <span className="relative z-10 flex items-center justify-center"><ItemIcon i={i} col={col} picked={picked} /></span>
      <span className="relative z-10 flex flex-col items-center min-[560px]:items-start gap-1 min-w-0 w-full min-[560px]:pl-1">
        <FitName text={tileName(p.skill)} testid={`powerup-skill-${i}`} />
        <span className="inline-flex items-baseline gap-1.5" style={{ color: col }} data-testid={`powerup-bonus-${i}`}>
          {un ? <><Star size={18} className="fill-current self-center" /><b className="font-fred text-[28px] min-[560px]:text-[32px] leading-none font-normal">+1</b><span className="font-body text-[14px]">level</span></>
            : <><Clock size={16} strokeWidth={2.6} className="self-center" /><b className="font-fred text-[28px] min-[560px]:text-[32px] leading-none font-normal tnum">+{p.days_bonus}</b><span className="font-body text-[14px]">days</span></>}
        </span>
        <span className={`pu-bar relative w-full h-2 rounded-full overflow-hidden ${picked ? "pu-bar-lit" : ""}`} style={{ background: "rgba(255,244,234,.1)", "--c": col }} data-testid={`powerup-bar-${i}`}>
          <span className="absolute inset-y-0 left-0 rounded-full pu-shine" style={{ width: `${pct}%`, background: col, boxShadow: picked ? `0 0 12px ${col}` : "none" }} />
        </span>
        <Stars n={(i % 3) + 1} col={col} />
      </span>
      {picked && <span className="pu-stamp z-0 absolute right-3 bottom-3 font-fred text-[15px] min-[560px]:text-[16px] px-2 py-0.5 rounded-md border-[3px] pointer-events-none" style={{ color: col, borderColor: col }} data-testid={`powerup-stamp-${i}`}>Equipped</span>}
    </button>
  );
};

// Days meter: base days, then a segment per equipped skill (in pick order) in its rarity colour.
export const DaysMeter = ({ base, powerUps, picked, total, un }) => {
  const max = un ? powerUps.length + 1 : base + powerUps.reduce((t, p) => t + p.days_bonus, 0);
  const w = (v) => `${(v / max) * 100}%`;
  return (
    <div className="shrink-0 h-6 flex items-center gap-3" data-testid="days-meter">
      <span className="font-fred text-[14px] min-[560px]:text-[15px] tnum shrink-0" data-testid="days-meter-start">{un ? "Lv 1" : base.toLocaleString("en-US")}</span>
      <span className="relative flex-1 h-2.5 mt-2 rounded-full bg-[rgba(255,244,234,.1)] flex">
        <span className="h-full rounded-l-full bg-[rgba(255,244,234,.35)]" style={{ width: w(un ? 1 : base) }} />
        {picked.map((i) => (
          <span key={i} className="seg-in relative h-full" style={{ width: w(un ? 1 : powerUps[i].days_bonus), background: RARITY[i % 3][1], boxShadow: `0 0 10px ${RARITY[i % 3][1]}` }} data-testid={`days-meter-seg-${i}`}>
            <Heart size={10} className="absolute -top-[13px] -left-[5px] text-[#FF7FB0] fill-[#FF7FB0]" />
          </span>
        ))}
      </span>
      <span className="font-fred text-[14px] min-[560px]:text-[15px] text-[var(--accent)] shrink-0 whitespace-nowrap" data-testid="days-meter-total">{un ? `Lv ${picked.length + 1}` : <><CountUp value={total} testid="days-meter-count" /> days</>}</span>
    </div>
  );
};

export const PowerUpCards = ({ powerUps, picked, onTap, un = false }) => {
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
    <div ref={wrap} className="pu-row flex-1 min-h-0 flex min-[560px]:grid min-[560px]:grid-cols-3 gap-4 overflow-x-auto overflow-y-hidden snap-x snap-mandatory -mx-4 px-4 min-[560px]:mx-0 min-[560px]:px-0 py-1" data-testid="powerup-cards">
      {powerUps.map((p, i) => <Tile key={i} p={p} i={i} picked={picked.includes(i)} onTap={onTap} un={un} />)}
    </div>
  );
};
