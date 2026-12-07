import { useEffect, useLayoutEffect, useRef } from "react";
import { BookOpen, Check, Clock, Cpu, Star, Wrench } from "lucide-react";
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
const tileName = (s) => {
  const parts = clipWords(titleCase(s), 4, false).split(" ");
  while (parts.length > 1 && SMALL.includes(parts[parts.length - 1].toLowerCase())) parts.pop();
  return parts.join(" ");
};

// Shrinks the tile name (min 11px; 3 lines on phones, 2 on wider screens) until it fits with no word cut.
const FitName = ({ text, testid }) => {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.fontSize = ""; el.style.letterSpacing = ""; el.style.textTransform = "";
      const lh = () => parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.2;
      const lines = window.innerWidth < 560 ? 3 : 2;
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
  return <span ref={ref} className="font-fred text-[14px] min-[560px]:text-[16px] leading-tight w-full [overflow-wrap:normal] [hyphens:manual]" data-testid={testid}>{text}</span>;
};

// 3D-looking item chip matching the scene's chip / book / wrench items.
const ItemIcon = ({ i, col, picked }) => {
  const Icon = ICONS[i % 3];
  return (
    <span className="pu-face relative shrink-0 w-[52px] h-[52px] rounded-[18px] flex items-center justify-center" data-testid={`powerup-icon-${i}`}
      style={{ background: `radial-gradient(circle at 32% 28%, #fff8 0%, ${col} 38%, ${col}99 100%)`, boxShadow: `0 8px 22px -6px ${col}, inset 0 -6px 12px rgba(0,0,0,.25), inset 0 3px 6px rgba(255,255,255,.35)`, color: "#1E1830" }}>
      <Icon size={30} strokeWidth={2.4} />
      {picked && (
        <span className="absolute inset-0 rounded-[20px] flex items-center justify-center bg-[rgba(30,24,48,.55)]" data-testid={`powerup-equipped-${i}`}>
          <Check size={40} strokeWidth={3.2} className="text-[var(--mint)] drop-shadow-[0_2px_6px_rgba(0,0,0,.6)]" />
        </span>
      )}
    </span>
  );
};

const Tile = ({ p, i, picked, onTap, un }) => {
  const [name, col] = RARITY[i % 3];
  const hover = (v) => desk.hoverItem(v ? i : null);
  return (
    <button
      data-testid={`powerup-card-${i}`}
      data-picked={picked ? "true" : "false"}
      aria-pressed={picked}
      aria-label={`${name} power-up: ${titleCase(p.skill)}, ${un ? "plus one hireability" : `plus ${p.days_bonus} days`}. ${p.why}`}
      title={p.why}
      onClick={() => onTap(i)}
      onMouseEnter={() => hover(true)} onMouseLeave={() => hover(false)} onFocus={() => hover(true)} onBlur={() => hover(false)}
      className="pu-tile ring-focus relative shrink-0 snap-center w-[148px] min-[560px]:w-auto rounded-[22px] px-3 pt-3 pb-2.5 flex flex-col items-center justify-center gap-1.5 text-center overflow-hidden"
      style={{ "--glow": `${col}aa`, background: picked ? `${col}1f` : "rgba(255,244,234,.05)", border: `2px solid ${col}${picked ? "" : "88"}`, boxShadow: `0 0 18px -8px ${col}` }}
    >
      <ItemIcon i={i} col={col} picked={picked} />
      <FitName text={tileName(p.skill)} testid={`powerup-skill-${i}`} />
      <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[14px] min-[560px]:text-[15px] font-body tnum" style={{ background: `${col}26`, color: col }} data-testid={`powerup-bonus-${i}`}>
        {un ? <><Star size={13} className="fill-current" /> +1</> : <><Clock size={13} strokeWidth={2.6} /> +{p.days_bonus}</>}
      </span>
    </button>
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
    <div ref={wrap} className="pu-row flex-1 min-h-[128px] max-h-[158px] flex min-[560px]:grid min-[560px]:grid-cols-3 gap-4 overflow-x-auto overflow-y-hidden snap-x snap-mandatory -mx-4 px-4 min-[560px]:mx-0 min-[560px]:px-0 py-1" data-testid="powerup-cards">
      {powerUps.map((p, i) => <Tile key={i} p={p} i={i} picked={picked.includes(i)} onTap={onTap} un={un} />)}
    </div>
  );
};
