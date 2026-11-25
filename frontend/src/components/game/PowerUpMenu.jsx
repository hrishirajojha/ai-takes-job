import { useEffect, useState } from "react";
import { Cursor } from "./Sprites";
import { sfx } from "../../lib/sound";

const EMERGENT = "https://emergent.sh";

export const PowerUpMenu = ({ powerUps }) => {
  const items = [...powerUps.map((p) => ({ ...p, label: `+1 SKILL: ${p.skill}` })), { oneUp: true, label: "1UP: BUILD WITH AI" }];
  const [sel, setSel] = useState(0);
  const cur = items[sel];

  useEffect(() => {
    const h = (e) => {
      if (e.target.closest?.("input,textarea,[role=dialog]")) return;
      if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => (s + 1) % items.length); sfx.click(); }
      if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => (s - 1 + items.length) % items.length); sfx.click(); }
      if (e.key === "Enter" && items[sel].oneUp && document.activeElement === document.body) window.open(EMERGENT, "_blank", "noopener");
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [items, sel]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
      <div className="panel p-4 md:p-5 flex flex-col gap-2.5" role="listbox" aria-label="Select power-up" data-testid="powerup-menu">
        <span className="font-ps text-[13px] md:text-[14px] text-[#00E436] mb-1">SELECT POWER-UP</span>
        {items.map((p, i) => {
          const on = i === sel;
          const bg = p.oneUp ? "#00E436" : on ? "#FFEC27" : "#000";
          return (
            <button
              key={p.label}
              role="option"
              aria-selected={on}
              data-testid={p.oneUp ? "powerup-item-1up" : `powerup-item-${i}`}
              onClick={() => { setSel(i); sfx.click(); }}
              className={`flex items-center gap-3 min-h-[52px] px-3 py-1.5 text-left text-[24px] md:text-[28px] leading-[1.05] ${p.oneUp && !on ? "opacity-90" : ""}`}
              style={{ background: bg, color: on || p.oneUp ? "#000" : "#FFF1E8", outline: on && p.oneUp ? "3px solid #FFF1E8" : "none", outlineOffset: 2 }}
            >
              <Cursor className={`shrink-0 ${on ? "blink" : "opacity-0"}`} />
              <span>{p.label}</span>
            </button>
          );
        })}
        <span className="text-[22px] text-[#C2C3C7] mt-1 hidden md:block">Use ↑ ↓ to move. Tap or click to select.</span>
      </div>
      <div className="panel p-4 md:p-5 flex flex-col gap-3" style={{ borderColor: cur.oneUp ? "#00E436" : "#FFF1E8" }} data-testid="powerup-detail">
        <span className={`font-ps text-[13px] md:text-[14px] leading-snug ${cur.oneUp ? "text-[#00E436]" : "text-[#FFEC27]"}`} data-testid="powerup-detail-title">{cur.label}</span>
        {cur.oneUp ? (
          <>
            <span className="text-[28px] md:text-[32px] leading-[1.1]">Don't compete with AI. Build with it.</span>
            <span className="text-[24px] md:text-[26px] text-[#C2C3C7] leading-tight">Make your first app on Emergent.</span>
            <a href={EMERGENT} target="_blank" rel="noreferrer" className="btn btn-g mt-auto" onClick={sfx.click} data-testid="build-with-ai-link">BUILD WITH AI →</a>
          </>
        ) : (
          <>
            <span className="text-[22px] text-[#C2C3C7]">WHY IT HELPS</span>
            <span className="text-[26px] md:text-[28px] leading-[1.1]" data-testid="powerup-why">{cur.why}</span>
            <span className="text-[22px] text-[#00E436] mt-2">FIRST STEP THIS WEEK</span>
            <span className="text-[26px] md:text-[28px] leading-[1.1]" data-testid="powerup-first-step">{cur.first_step}</span>
          </>
        )}
      </div>
    </div>
  );
};
