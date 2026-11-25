import { useEffect, useRef, useState } from "react";
import { Frame, Hud } from "./Crt";
import { Worker } from "./Sprites";

const MAIN = ["SCANNING RESUME…", "14 USES OF 'SYNERGY' DETECTED", "ASKING HR WHAT YOU ACTUALLY DO…", "HR IS ALSO UNSURE", "COMPARING YOU TO A $20/MONTH PLAN…", "CALCULATING DAYS REMAINING…"];
const QUICK = ["LOOKING UP YOUR JOB TITLE…", "1,204 JOB ADS SAY 'FAST-PACED'", ...MAIN.slice(2)];
const FILLER = ["CIRCLING BACK…", "TAKING THIS OFFLINE…", "SCHEDULING A MEETING ABOUT THE MEETING…", "WAITING FOR SIGN-OFF FROM LEGAL…", "STILL CALCULATING. PER MY LAST EMAIL."];
const FINAL = "ROUNDING DOWN. SORRY.";

export default function ScanningScreen({ ready, onFinish, quick }) {
  const LINES = quick ? QUICK : MAIN;
  const [log, setLog] = useState([LINES[0]]);
  const step = useRef(1);
  const finished = useRef(false);
  const readyRef = useRef(ready);
  readyRef.current = ready;

  useEffect(() => {
    const id = setInterval(() => {
      if (finished.current) return;
      const i = step.current;
      let line;
      if (i < LINES.length) line = LINES[i];
      else if (readyRef.current) {
        line = FINAL;
        finished.current = true;
        setTimeout(onFinish, 1200);
      } else line = FILLER[(i - LINES.length) % FILLER.length];
      step.current += 1;
      setLog((l) => [...l, line].slice(-5));
    }, 1200);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onFinish]);

  return (
    <Frame testid="scanning-screen">
      <div className="relative z-10 px-4 py-5 md:px-12 md:py-8 flex flex-col gap-8 md:gap-10">
        <Hud testid="scan-hud" items={[["1UP", "------"], [null, "STAGE 3 — HR REVIEW"], ["CREDIT", "01"]]} />
        <div className="relative h-[300px] md:h-[380px] border-4 border-[#1D2B53] overflow-hidden" data-testid="scan-target-area">
          <div className="absolute inset-0 flex items-center justify-center"><Worker size={132} /></div>
          <div className="absolute top-1/2 -translate-y-1/2 w-[120px] h-[170px] sweep" data-testid="scan-reticle">
            {[["left-0 top-0", "border-l-4 border-t-4"], ["right-0 top-0", "border-r-4 border-t-4"], ["left-0 bottom-0", "border-l-4 border-b-4"], ["right-0 bottom-0", "border-r-4 border-b-4"]].map(([p, b]) => (
              <span key={p} className={`absolute ${p} ${b} w-6 h-6 border-[#29ADFF]`} />
            ))}
            <span className="absolute left-1/2 top-0 bottom-0 w-[2px] bg-[#29ADFF] opacity-60" />
          </div>
          <span className="font-ps text-[13px] absolute top-3 left-3 bg-[#29ADFF] text-black px-2 py-1 blink">SCANNING…</span>
        </div>
        <div className="flex flex-col gap-2 min-h-[190px]" data-testid="scan-log" aria-live="polite">
          {log.map((l, i) => (
            <span key={`${l}-${i}`} className={`text-[26px] md:text-[32px] leading-tight ${i === log.length - 1 ? "text-[#29ADFF] glow-b" : "text-[#C2C3C7]"}`} data-testid={i === log.length - 1 ? "scan-current-line" : undefined}>
              &gt; {l}{i === log.length - 1 && <span className="blink">_</span>}
            </span>
          ))}
        </div>
      </div>
    </Frame>
  );
}
