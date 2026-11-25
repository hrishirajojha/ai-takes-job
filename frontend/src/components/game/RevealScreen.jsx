import { useCallback, useEffect, useRef, useState } from "react";
import { Frame, Hud } from "./Crt";
import { Sky } from "./Scene";
import { Worker, Boss, Hearts, Reticle, QuickTag } from "./Sprites";
import { FlyingCoins } from "./Coins";
import { SlotNumber } from "./SlotNumber";
import { useReducedMotion } from "../../lib/hooks";
import { sfx } from "../../lib/sound";

const HpBar = ({ label, segs, color, red, testid }) => (
  <div className={`flex flex-col gap-2 ${red ? "md:items-end" : ""}`} data-testid={testid}>
    <span className={`font-ps text-[13px] leading-snug ${red ? "text-[#FF004D]" : ""}`}>{label}</span>
    <div className="self-stretch h-[22px] border-[3px] p-[3px] flex gap-[3px]" style={{ borderColor: red ? "#FF004D" : "#FFF1E8" }}>
      {Array.from({ length: 20 }, (_, i) => <div key={i} className="flex-1" style={{ background: i < segs ? color : "#1D2B53" }} />)}
    </div>
  </div>
);

const hpColor = (hp) => (hp <= 6 ? "#FF004D" : hp <= 12 ? "#FFA300" : "#00E436");

export default function RevealScreen({ result, onContinue }) {
  const reduced = useReducedMotion();
  const [stage, setStage] = useState(reduced ? 2 : 0);
  const [shake, setShake] = useState(false);
  const [laugh, setLaugh] = useState(false);
  const sceneRef = useRef(null);
  const playerRef = useRef(null);
  const bossRef = useRef(null);
  const hp = Math.max(1, Math.min(20, Math.round((100 - result.automation_score) / 5)));
  const hearts = Math.max(1, Math.min(3, result.human_skills.length));

  useEffect(() => { if (!reduced) sfx.alarm(); }, [reduced]);

  const getPath = useCallback(() => {
    const s = sceneRef.current?.getBoundingClientRect();
    const p = playerRef.current?.getBoundingClientRect();
    const b = bossRef.current?.getBoundingClientRect();
    if (!s || !p || !b) return null;
    const p0 = [p.left - s.left + p.width / 2, p.top - s.top + p.height * 0.35];
    const p2 = [b.left - s.left + b.width / 2, b.top - s.top + b.height * 0.53];
    return { p0, p1: [(p0[0] + p2[0]) / 2, s.height * 0.02], p2 };
  }, []);

  const land = useCallback(() => {
    setStage(2);
    if (!reduced) { sfx.jackpot(); setShake(true); setTimeout(() => setShake(false), 340); }
    setTimeout(() => { setLaugh(true); sfx.laugh(); }, reduced ? 0 : 700);
    setTimeout(() => setLaugh(false), reduced ? 2500 : 3200);
  }, [reduced]);

  const [line0, ...rest] = result.boss_lines;

  return (
    <Frame tint="crt-red" testid="reveal-screen" className={shake ? "shake" : ""}>
      <div className="relative z-10 px-4 py-5 md:px-10 md:py-7 flex flex-col gap-4 md:gap-5">
        <Hud testid="reveal-hud" items={[["1UP", result.initials], [null, "STAGE 4 — THE OFFICE"], ["TIME", stage === 2 ? result.days : "----"]]} />
        {result.mode === "quick" && <QuickTag />}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-10">
          <HpBar label={`YOU — ${result.job_title}`} segs={hp} color={hpColor(hp)} testid="player-hp-bar" />
          <HpBar label={`BOSS — ${result.replacement_name}`} segs={20} color="#FF004D" red testid="boss-hp-bar" />
        </div>

        <div className="relative">
          <div ref={sceneRef} className="relative h-[390px] md:h-[520px] overflow-hidden shadow-[0_0_0_4px_#FFF1E8]" data-testid="boss-scene">
            <Sky />
            <div className="absolute left-[4%] bottom-[16%] flex flex-col items-center gap-5 z-10">
              <Hearts filled={hearts} size={22} testid="reveal-hearts" />
              <Reticle color="#FF004D" label="TARGET ACQUIRED" labelBlink={!reduced} testid="target-acquired-reticle">
                <div ref={playerRef} className="pt-4"><Worker size={60} className="md:hidden" /><Worker size={84} className="hidden md:block" /></div>
              </Reticle>
            </div>
            <div className="absolute right-[3%] bottom-[16%] flex flex-col items-center gap-1 z-10">
              {laugh ? (
                <span className="font-ps text-[13px] text-black bg-[#FFEC27] px-3 py-2" data-testid="boss-laugh-tag">HA! HA! HA!</span>
              ) : (
                <span className={`font-ps text-[13px] text-black bg-[#FF004D] px-3 py-2 ${reduced ? "" : "blink"}`} data-testid="boss-warning-tag">WARNING!!</span>
              )}
              <div ref={bossRef} className={laugh ? "dance" : ""} data-testid="boss-sprite"><Boss size={132} className="md:hidden" /><Boss size={230} className="hidden md:block" /></div>
            </div>
            <div className="absolute top-[3%] left-[3%] md:left-auto md:right-[3%] w-[60%] md:w-[30%] z-10 bg-[#FFF1E8] text-black px-3 py-2.5 shadow-[0_0_0_4px_#000,6px_6px_0_4px_#000]" data-testid="boss-speech-bubble">
              <span className="text-[22px] md:text-[26px] leading-[1.05] block">{line0}</span>
              <span className="absolute -bottom-[16px] right-[8%] md:right-[40%] w-[12px] h-[12px] bg-[#FFF1E8] shadow-[4px_4px_0_0_#000]" />
            </div>
            <FlyingCoins words={result.resume_words} getPath={getPath} run={stage === 0} onDone={() => setStage(1)} />
          </div>

          {stage >= 1 && (
            <div className="mt-5 md:mt-0 md:absolute md:left-[22%] md:right-[30%] md:top-[5%] flex flex-col items-center gap-3 md:gap-4 z-20 text-center" data-testid="game-over-block">
              <span className="font-ps text-[#FF004D] glow-r" style={{ fontSize: "clamp(30px, 8vw, 52px)", textShadow: "5px 5px 0 #7E2553" }} data-testid="game-over-title">GAME OVER</span>
              <span className={`font-ps text-[16px] md:text-[22px] ${stage === 1 && !reduced ? "blink" : ""}`}>CONTINUE?</span>
              <div className="flex items-end gap-3">
                <SlotNumber target={result.days} run={stage === 1} onLand={land} instant={reduced} />
                <span className="font-ps text-[16px] md:text-[22px] pb-1">DAYS</span>
              </div>
            </div>
          )}
        </div>

        {stage === 2 && (
          <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-4 md:gap-6" data-testid="reveal-details">
            <div className="panel p-4 md:p-5 flex flex-col gap-2.5" data-testid="boss-dialogue-box">
              <span className="font-ps text-[13px] text-[#FF004D]">{result.replacement_name}:</span>
              {rest.map((l, i) => <span key={i} className="text-[26px] md:text-[30px] leading-[1.1]" data-testid={`boss-line-${i}`}>“{l}”</span>)}
              <span className="text-[24px] md:text-[26px] leading-tight text-[#C2C3C7]" data-testid="tasks-eaten-text">
                TASKS EATEN SO FAR: {result.tasks_eaten.join(", ")}.
              </span>
            </div>
            <div className="panel p-4 md:p-5 flex flex-col gap-3 justify-between">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <span className="font-ps text-[13px]">SKILLS AI CAN'T EAT</span>
                <Hearts filled={hearts} size={30} testid="details-hearts" />
              </div>
              <span className="text-[24px] text-[#C2C3C7]">TASKS LOST: <span className="text-[#FFEC27]">{result.automation_score}%</span></span>
              <button className="btn btn-g w-full" onClick={() => { sfx.click(); onContinue(); }} data-testid="press-start-continue-button">
                <span className={reduced ? "" : "blink"}>PRESS START</span> → POWER-UPS
              </button>
            </div>
          </div>
        )}
        <span className="text-[22px] text-[#C2C3C7] pb-2" data-testid="entertainment-disclaimer">For entertainment. Not career advice.</span>
      </div>
    </Frame>
  );
}
