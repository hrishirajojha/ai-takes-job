import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Heart, Info, ScanLine, Share2 } from "lucide-react";
import { EMERGENT_LOGO, EMERGENT_URL } from "../../lib/api";
import { Caption, Hearts, frame } from "./Ui";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../ui/tooltip";
import { DaysMeter, PowerUpCards, clipWords, shortName, tidyWords } from "./PowerUpCards";
import { desk } from "../../lib/desk3d";
import { sfx } from "../../lib/sound";
import { dialogue, useLine } from "../../lib/dialogue";
import { music } from "../../lib/music";
import { ALL_EQUIPPED, EQUIP_BOT, EQUIP_YOU, HISCORES, POWERUPS, UNEMP_LEVEL_YOU, UNEMP_POWERUPS } from "../../lib/lines";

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
        <span key={i} className="tag font-human !text-[15px] !static !opacity-100 inline-flex items-center gap-1.5" data-testid={`human-skill-${i}`}>
          <Heart size={12} className="text-[#FF7FB0] fill-[#FF7FB0]" /> {tidyWords(s, 3)}
        </span>
      ))}
    </div>
  );
};

const BuildBanner = ({ un = false, testid = "build-with-ai-banner", className = "" }) => (
  <a
    href={EMERGENT_URL}
    target="_blank"
    rel="noreferrer"
    onClick={sfx.click}
    data-testid={testid}
    className={`ring-focus h-11 min-w-0 max-w-full shrink-0 rounded-full pl-1.5 pr-4 items-center justify-center gap-2.5 ${className} transition-transform hover:-translate-y-0.5 ${un ? "ring-2 ring-[#FFD27A] shadow-[0_0_24px_rgba(124,224,181,.5)]" : ""}`}
    style={{ background: "#7CE0B5", color: "#0E2A20" }}
  >
    <span className="bg-white rounded-[8px] p-[4px] flex items-center justify-center shrink-0">
      <img src={EMERGENT_LOGO} alt="Emergent" crossOrigin="anonymous" className="h-6 min-[560px]:h-7 w-auto block" data-testid={`${testid}-logo`} />
    </span>
    <span className="font-body text-[14px] min-[560px]:text-[15px] truncate" data-testid="build-with-ai-text">{un ? (window.innerWidth < 560 ? "Build a job on Emergent" : "Build a job: make your first app on Emergent") : "Make your first app on Emergent"}</span>
    <ArrowRight size={18} className="shrink-0" />
  </a>
);

const Tip = ({ label, children }) => (
  <Tooltip>
    <TooltipTrigger asChild>{children}</TooltipTrigger>
    <TooltipContent className="font-body text-[14px] sm:text-[15px]">{label}</TooltipContent>
  </Tooltip>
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
  // Equipping speaks that skill's "this week" step; falls back to a short quip if missing.
  const reacts = useMemo(() => powerUps.map((p, i) => [p.first_step ? ["bot", `This week: ${p.first_step.replace(/\.?$/, ".")}`, { gag: "sip" }] : i % 2 ? ["you", any(EQUIP_YOU)] : ["bot", fill(any(EQUIP_BOT), p), { gag: "sip" }]]), [powerUps]); // eslint-disable-line react-hooks/exhaustive-deps

  const pop = (txt, id) => {
    const pos = desk.screenPos("you") || { x: window.innerWidth / 2, y: window.innerHeight * 0.35 };
    setPops((p) => [...p, { id, x: pos.x, y: pos.y, txt }]);
    setTimeout(() => setPops((p) => p.filter((x) => x.id !== id)), 1100);
  };
  const land = (i) => {
    if (pickedRef.current.includes(i)) return;
    pickedRef.current = [...pickedRef.current, i];
    setPicked((p) => (p.includes(i) ? p : [...p, i]));
    sfx.levelup();
    const n = pickedRef.current.length;
    dialogue.say(un ? [["you", UNEMP_LEVEL_YOU[n] || "Level up.", { gag: "snap" }]] : n === powerUps.length ? ALL_EQUIPPED : reacts[i]);
    pop(un ? "+1 Hireability ★" : `+${powerUps[i].days_bonus} days`, `${Date.now()}-${i}`);
  };
  const fly = (i) => Promise.race([desk.equip(i), new Promise((r) => setTimeout(r, 650))]);
  const equip = (i) => {
    if (pickedRef.current.includes(i) || flying.current.has(i)) return;
    flying.current.add(i);
    fly(i).then(() => { flying.current.delete(i); land(i); });
  };
  const equipAll = () => {
    const left = powerUps.map((_, i) => i).filter((i) => !pickedRef.current.includes(i) && !flying.current.has(i));
    if (!left.length) return;
    sfx.click();
    left.forEach((i) => flying.current.add(i));
    Promise.all(left.map(fly)).then(() => {
      left.forEach((i) => flying.current.delete(i));
      pickedRef.current = [...pickedRef.current, ...left];
      setPicked([...pickedRef.current]);
      sfx.levelup();
      dialogue.say(un ? [["you", UNEMP_LEVEL_YOU[3], { gag: "snap" }]] : ALL_EQUIPPED);
      pop(un ? `+${left.length} Hireability ★` : `+${left.reduce((t, i) => t + powerUps[i].days_bonus, 0)} days`, `${Date.now()}-all`);
    });
  };
  const tap = (i) => { sfx.click(); equip(i); };
  const tapRef = useRef(tap);
  tapRef.current = tap;

  useEffect(() => {
    desk.setMode("idle"); desk.slump(false); desk.clearTools(true); desk.clearPaper(); frame("items", 0, 0); music.setMode("power");
    dialogue.screen("powerups", { intro: pickedRef.current.length ? [] : un ? [["bot", "Each one levels you *up.*", { gag: "happy" }]] : [["bot", "Take these. Quick."], ["bot", "Before I *change my mind.*", { gag: "sip" }]], idle: un ? UNEMP_POWERUPS : POWERUPS, toolName: tool, reactions: { hiscores: HISCORES } });
    dialogue.prepare(un ? UNEMP_LEVEL_YOU.filter(Boolean).map((t) => ["you", t]) : [...reacts.flat(), ...ALL_EQUIPPED]);
    desk.setItemLabels(powerUps.map((p) => clipWords(shortName(p.skill), 2, false)));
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
      <Caption small place="side" line={line} fallback={maxed ? (un ? "Max level. Interview-ready." : `Max level. ${total.toLocaleString("en-US")} days.`) : un ? "Each one levels you up." : "Take these. Quick."} testid="powerup-caption" />
      <div ref={area} className="lp-hide flex-1 min-h-[35%] min-[560px]:min-h-[30%] [@media(max-height:759px)]:min-h-[30%]" data-testid="powerup-scene-area" />
      <SkillTags skills={result.human_skills || []} area={area} />
      <section className="pu-panel glass lp-full pointer-events-auto rise shrink-0 mt-auto w-[calc(100%-16px)] mx-auto md:w-[calc(100%-48px)] md:max-w-[960px] !rounded-[28px] lp-pb px-4 pt-3 pb-3 md:px-6 flex flex-col gap-2.5" data-testid="powerup-step">
        <TooltipProvider delayDuration={200}>
        <div className="shrink-0 grid grid-cols-[auto_1fr] min-[560px]:grid-cols-[1fr_auto_1fr] items-center gap-2 min-h-[48px] -mb-1">
          <div className="flex items-center gap-2">
          <Hearts filled={picked.length} size={22} testid="powerup-hearts" />
          {!maxed && <button className="pill !min-h-[44px] !px-2.5 min-[560px]:!px-3 !text-[13px] min-[560px]:!text-[14px] !tracking-normal min-[560px]:!tracking-wide shrink-0" onClick={equipAll} data-testid="equip-all-button">Equip all</button>}
          {result.mode === "quick" && (
            <Tip label="Quick play: based on your job title only">
              <button className={`w-8 h-8 rounded-full items-center justify-center text-[var(--muted)] hover:text-[var(--fg)] ${maxed ? "flex" : "hidden min-[560px]:flex"}`} aria-label="Quick play: based on your job title only" data-testid="quick-info-button"><Info size={17} /></button>
            </Tip>
          )}
          </div>
          <BuildBanner un={un} className="hidden min-[560px]:flex" />
          <div className="justify-self-end flex items-center gap-2">
            {result.mode === "quick" && (
              <Tip label={un ? "Scan my resume" : "Roast me with my resume"}>
                <button className="pill !min-h-[48px] !w-12 !px-0 justify-center" aria-label={un ? "Scan my resume" : "Roast me with my resume"} onClick={() => { sfx.click(); onFullScan(); }} data-testid="personal-roast-full-scan-button"><ScanLine size={19} /></button>
              </Tip>
            )}
            <Tip label="Share your result">
              <button className="pill pill-primary !min-h-[48px] !px-4 max-[767px]:!w-12 max-[767px]:!px-0 justify-center !text-[14px] tracking-wide" aria-label="Share" onClick={() => { sfx.click(); onNext(); }} data-testid="powerups-next-button"><Share2 size={17} /> <span className="hidden md:inline">SHARE</span></button>
            </Tip>
          </div>
        </div>
        </TooltipProvider>
        <PowerUpCards powerUps={powerUps} picked={picked} onTap={tap} un={un} />
        <DaysMeter base={result.days} powerUps={powerUps} picked={picked} total={total} un={un} />
        <BuildBanner un={un} testid="build-with-ai-banner-mobile" className="flex min-[560px]:hidden w-full" />
      </section>
      {pops.map((p) => (
        <span key={p.id} className="floatup fixed z-30 pointer-events-none font-fred text-[26px] text-[var(--accent)] drop-shadow-[0_2px_10px_rgba(0,0,0,.6)] whitespace-nowrap" style={{ left: p.x, top: p.y }} data-testid="plus-days-pop">
          {p.txt}
        </span>
      ))}
    </>
  );
};
