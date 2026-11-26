import { useEffect, useRef, useState } from "react";
import { Caption, Screen, TopBar, frame } from "./Ui";
import { desk } from "../../lib/desk3d";
import { playVoice, prepareVoices, stopVoice } from "../../lib/voice";

const MAIN = ["Scanning resume…", "14 uses of “synergy” detected.", "Asking HR what you actually do…", "HR is also unsure.", "Comparing you to a $20/month plan…", "Calculating days remaining…"];
const QUICK = ["Looking up your job title…", "1,204 job ads say “fast-paced”.", ...MAIN.slice(2)];
const FILLER = ["Circling back…", "Taking this offline…", "Scheduling a meeting about the meeting…", "Waiting for sign-off from legal…", "Still calculating. Per my last email."];
const FINAL = "Done. Brace yourself.";

export default function ScanningScreen({ ready, onFinish, quick }) {
  const LINES = quick ? QUICK : MAIN;
  const [log, setLog] = useState([LINES[0]]);
  const step = useRef(1);
  const finished = useRef(false);
  const readyRef = useRef(ready);
  readyRef.current = ready;

  useEffect(() => {
    desk.setMode("scan"); frame("bot", 0, 0); desk.talk("bot");
    prepareVoices([...LINES, ...FILLER, FINAL].map((text) => ({ who: "bot", text })));
    let quiet;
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
      desk.talk("bot");
      clearTimeout(quiet);
      quiet = setTimeout(() => desk.talk(null), 800);
      setLog((l) => [...l, line].slice(-4));
    }, 1200);
    return () => { clearInterval(id); clearTimeout(quiet); stopVoice(); desk.setMode("idle"); desk.talk(null); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onFinish]);

  const current = log[log.length - 1];
  useEffect(() => { playVoice({ who: "bot", text: current }, { robot: true, noInterrupt: true }); }, [current]);
  return (
    <Screen testid="scanning-screen">
      <TopBar testid="scan-hud" />
      <Caption who="The AI" text={current} testid="scan-current-line" />
      <div className="flex-1" />
      <section className="glass lp-full pointer-events-auto h-[132px] overflow-hidden shrink-0 mx-3 mb-[calc(env(safe-area-inset-bottom,0px)+12px)] md:mx-auto md:w-[480px] px-5 py-4 flex flex-col gap-2" data-testid="scan-log" aria-hidden="true">
        <div className="flex items-center justify-between text-[14px] text-[var(--muted)]">
          <span className="font-fred font-semibold text-[var(--cyan)]" data-testid="scan-target-area">Scanning…</span>
          <span>{quick ? "Quick play" : "Full scan"}</span>
        </div>
        <div className="h-2 rounded-full bg-[rgba(255,244,234,.08)] overflow-hidden">
          <div className="h-full rounded-full bg-[var(--cyan)] transition-[width] duration-700" style={{ width: `${Math.min(96, step.current * 12)}%` }} />
        </div>
        {log.slice(0, -1).map((l, i) => <span key={`${l}-${i}`} className="text-[14px] text-[var(--muted)] opacity-70">{l}</span>)}
      </section>
    </Screen>
  );
}
