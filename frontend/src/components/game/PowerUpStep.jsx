import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Heart, ScanLine } from "lucide-react";
import { Caption, Hearts, QuickTag, frame } from "./Ui";
import { PowerUpCards, clipWords, shortName } from "./PowerUpCards";
import { desk } from "../../lib/desk3d";
import { sfx } from "../../lib/sound";
import { dialogue, useLine } from "../../lib/dialogue";
import { music } from "../../lib/music";
import { ALL_EQUIPPED, EQUIP_BOT, EQUIP_TOOL, EQUIP_YOU, HISCORES, POWERUPS, UNEMP_LEVEL_YOU, UNEMP_POWERUPS } from "../../lib/lines";

const any = (a) => a[Math.floor(Math.random() * a.length)];
const fill = (t, p) => t.replace("{skill}", shortName(p.skill)).replace("{x}", p.days_bonus);

const SKILL_ANCHOR = [-1.2, 2.45, -0.35];

const SkillTags = ({ skills, area }) => {
  const ref = useRef(null);
  useEffect(() => {
    let raf;
    const loop = () => {
      const el = ref.current, p = desk.worldToScreen(SKILL_ANCHOR), a = area.current?.getBoundingClientRect();
      const narrow = window.innerWidth < 560;
      if (el) el.style.flexDirection = narrow ? "row" : "column";
      if (el && p && a) {
        const x = narrow ? (window.innerWidth - el.offsetWidth) / 2 : Math.max(8, p.x - el.offsetWidth);
        const y = narrow ? a.bottom - el.offsetHeight - 10 : Math.max(96, p.y);
        el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
        el.style.opacity = "1";
      }
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div ref={ref} className="fixed left-0 top-0 z-10 flex flex-col flex-wrap justify-center items-end gap-2 max-w-[calc(100vw-16px)] pointer-events-none opacity-0" data-testid="ai-cant-eat-strip" aria-label="Skills AI can't eat">
      {skills.slice(0, window.innerWidth < 560 ? 2 : 3).map((s, i) => (
        <span key={i} className="tag !static !opacity-100 inline-flex items-center gap-1.5" data-testid={`human-skill-${i}`}>
          <Heart size={12} className="text-[#FF7FB0] fill-[#FF7FB0]" /> {clipWords(s, 3, false)}
        </span>
      ))}
    </div>
  );
};

const BuildBanner = ({ un = false }) => (
  <a
    href="https://emergent.sh"
    target="_blank"
    rel="noreferrer"
    onClick={sfx.click}
    data-testid="build-with-ai-banner"
    className={`lp-banner ring-focus h-16 shrink-0 rounded-[18px] px-3 flex items-center gap-3 transition-transform hover:-translate-y-0.5 ${un ? "ring-2 ring-[#FFD27A] shadow-[0_0_28px_rgba(124,224,181,.55)]" : ""}`}
    style={{ background: "#7CE0B5", color: "#0E2A20" }}
  >
    <span data-testid="oneup-icon" className="w-11 h-11 rounded-xl bg-[#0E2A20] flex flex-col items-center justify-center shrink-0">
      <Heart size={16} className="text-[#FF7FB0] fill-[#FF7FB0]" />
      <span className="font-fred text-[13px] text-[#7CE0B5] leading-none mt-0.5">1UP</span>
    </span>
    <span className="flex flex-col min-[560px]:flex-row min-[560px]:items-baseline gap-0 min-[560px]:gap-2 min-w-0 flex-1 whitespace-nowrap overflow-hidden leading-tight">
      <span className="font-fred text-[15px] min-[560px]:text-[17px] shrink-0">Build with AI</span>
      <span className="lp-hide text-[13px] min-[560px]:text-[15px] truncate" data-testid="build-with-ai-text">{un ? "Don't wait for a job. Build one. Make your first app on Emergent." : "Make your first app on Emergent"}</span>
    </span>
    <span className="flex items-center gap-1.5 font-fred text-[15px] min-[560px]:text-[17px] shrink-0">
      <span data-testid="build-with-ai-stat">{un ? <>MAX<span className="hidden min-[400px]:inline lp-hide"> LEVEL: Builder</span></> : "+∞ days"}</span><ArrowRight size={18} />
    </span>
  </a>
);

export const PowerUpStep = ({ result, powerUps, picked, setPicked, total, onNext, onFullScan }) => {
  const [pops, setPops] = useState([]);
  const flying = useRef(new Set());
  const pickedRef = useRef(picked);
  const area = useRef(null);
  pickedRef.current = picked;
  const maxed = picked.length === powerUps.length;
  const line = useLine();
  const tool = result.tools?.[0]?.name || result.replacement_name;
  const un = !!result.unemployed;
  const reacts = useMemo(() => powerUps.map((p, i) => [["you", fill(any(EQUIP_YOU), p)], ["bot", fill(any(EQUIP_BOT), p)], ["tool", EQUIP_TOOL[i % EQUIP_TOOL.length], { gag: "highfive" }]]), [powerUps]);

  const land = (i) => {
    setPicked((p) => (p.includes(i) ? p : [...p, i]));
    sfx.levelup();
    const all = new Set([...pickedRef.current, i]).size === powerUps.length;
    const lvl = new Set([...pickedRef.current, i]).size + 1;
    dialogue.say(un ? [["you", UNEMP_LEVEL_YOU[lvl - 1] || "Level up.", { gag: "snap" }]] : all ? [...reacts[i], ...ALL_EQUIPPED] : reacts[i]);
    const pos = desk.screenPos("you") || { x: window.innerWidth / 2, y: window.innerHeight * 0.35 };
    const id = `${Date.now()}-${i}`;
    setPops((p) => [...p, { id, x: pos.x, y: pos.y, txt: un ? "+1 Hireability ★" : `+${powerUps[i].days_bonus} days` }]);
    setTimeout(() => setPops((p) => p.filter((x) => x.id !== id)), 1100);
  };
  const equip = (i) => {
    if (pickedRef.current.includes(i) || flying.current.has(i)) return;
    flying.current.add(i);
    Promise.race([desk.equip(i), new Promise((r) => setTimeout(r, 1200))]).then(() => { flying.current.delete(i); land(i); });
  };
  const tap = (i) => { sfx.click(); equip(i); };
  const tapRef = useRef(tap);
  tapRef.current = tap;

  useEffect(() => {
    desk.setMode("idle"); desk.slump(false); desk.clearTools(true); desk.clearPaper(); frame("items", 0, 0); music.setMode("power");
    dialogue.screen("powerups", { intro: pickedRef.current.length ? [] : un ? [["bot", "Each one levels you *up.*", { gag: "happy" }]] : [["bot", "Take these. Quick."], ["bot", "Before I *change my mind.*", { gag: "sip" }]], idle: un ? UNEMP_POWERUPS : POWERUPS, toolName: tool, reactions: { hiscores: HISCORES } });
    dialogue.prepare(un ? UNEMP_LEVEL_YOU.filter(Boolean).map((t) => ["you", t]) : reacts.flat());
    desk.setItemLabels(powerUps.map((p) => shortName(p.skill)));
    desk.showItems(pickedRef.current);
    desk.setHandlers({ onTap: null, onItem: (i) => tapRef.current(i) });
    const sync = () => { const r = area.current?.getBoundingClientRect(); if (r) desk.setFrameRect({ top: r.top + (window.innerHeight < 760 ? 48 : 72), bottom: r.bottom }); };
    sync();
    const ro = new ResizeObserver(sync);
    if (area.current) ro.observe(area.current);
    window.addEventListener("resize", sync);
    return () => { dialogue.stop("powerups"); ro.disconnect(); window.removeEventListener("resize", sync); desk.setFrameRect(null); desk.setHandlers({ onItem: null }); desk.hoverItem(null); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <Caption small line={line} fallback={maxed ? (un ? "Max level. Interview-ready." : `Max level. ${total.toLocaleString("en-US")} days.`) : un ? "Each one levels you up." : "Take these. Quick."} testid="powerup-caption" />
      <div ref={area} className="lp-hide flex-1 min-h-[35%] min-[560px]:min-h-[30%] [@media(max-height:759px)]:min-h-[30%]" data-testid="powerup-scene-area" />
      <SkillTags skills={result.human_skills || []} area={area} />
      <section className="glass lp-full pointer-events-auto rise shrink-0 mt-auto w-full md:w-[calc(100%-48px)] md:max-w-[1080px] md:mx-auto !rounded-b-none !rounded-t-[28px] lp-pb px-4 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)+20px)] md:px-6 flex flex-col gap-3" data-testid="powerup-step">
        <div className="flex items-center gap-3 min-h-[44px]">
          <h2 className="font-fred text-[18px] md:text-[20px] hidden min-[560px]:block lp-hide">Pick a power-up</h2>
          <Hearts filled={picked.length} size={20} testid="powerup-hearts" />
          {maxed
            ? <span data-testid="max-level-banner" className="fade font-fred text-[13px] min-[560px]:text-[15px] text-[var(--accent)] whitespace-nowrap max-[439px]:hidden lp-hide">{un ? "Interview-ready!" : "Max level!"}</span>
            : result.mode === "quick" && <span className="hidden md:inline-flex lp-hide"><QuickTag /></span>}
          <div className="ml-auto flex items-center gap-2">
            {result.mode === "quick" && (
              <button className="pill !min-h-[48px] !px-3.5 !text-[13px]" onClick={() => { sfx.click(); onFullScan(); }} data-testid="personal-roast-full-scan-button"><ScanLine size={15} /> <span className="hidden min-[400px]:inline lp-hide">{un ? "Scan resume" : "Roast me"}</span></button>
            )}
            <button className="pill pill-primary !min-h-[48px] !px-4 !text-[13px] min-[560px]:!text-[15px]" onClick={() => { sfx.click(); onNext(); }} data-testid="powerups-next-button">Share <ArrowRight size={17} /></button>
          </div>
        </div>
        <PowerUpCards powerUps={powerUps} picked={picked} onTap={tap} un={un} />
        <BuildBanner un={un} />
      </section>
      {pops.map((p) => (
        <span key={p.id} className="floatup fixed z-30 pointer-events-none font-fred text-[26px] text-[var(--accent)] drop-shadow-[0_2px_10px_rgba(0,0,0,.6)] whitespace-nowrap" style={{ left: p.x, top: p.y }} data-testid="plus-days-pop">
          {p.txt}
        </span>
      ))}
    </>
  );
};
