import { useEffect, useRef, useState } from "react";
import { Caption, Screen, TopBar, frame } from "./Ui";
import { desk } from "../../lib/desk3d";
import { dialogue, useLine } from "../../lib/dialogue";
import { SCAN_QUICK, SCAN_RESUME, retryLine } from "../../lib/lines";

export default function ScanningScreen({ ready, onFinish, quick, say, retry = false }) {
  const line = useLine();
  const [log, setLog] = useState([]);
  const [n, setN] = useState(0);
  const finished = useRef(false);
  const stale = useRef(line);
  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    let go = false;
    const next = () => { if (!go) { go = true; dialogue.stop("scan"); onFinish(); } };
    dialogue.finishCurrent(next);
    setTimeout(next, 7000);
  };

  useEffect(() => {
    desk.setMode("scan"); frame("bot", 0, 0);
    const base = say || (quick ? SCAN_QUICK : SCAN_RESUME);
    dialogue.screen("scan", { intro: retry ? [["bot", retryLine(), { gag: "happy" }], base[1]] : base.slice(0, 2) });
    return () => { dialogue.stop("scan"); desk.setMode("idle"); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (ready) finish(); }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (line && line !== stale.current) { setLog((l) => [...l, { t: line.text.replace(/\*/g, ""), who: line.who }].slice(-6)); setN((x) => x + 1); } }, [line]);

  const current = line?.text || (quick ? "Looking up your job title." : "Reading your resume.");
  return (
    <Screen testid="scanning-screen">
      <TopBar testid="scan-hud" />
      <Caption line={line} fallback={current} testid="scan-current-line" />
      <div className="flex-1" />
      <section className="glass lp-full pointer-events-auto h-[132px] overflow-hidden shrink-0 mx-3 mb-[calc(env(safe-area-inset-bottom,0px)+12px)] md:mx-auto md:w-[480px] px-5 py-4 flex flex-col gap-2 font-bot text-[#BFF6FF]" data-testid="scan-log" aria-hidden="true">
        <div className="flex items-center justify-between text-[14px] sm:text-[15px] text-[var(--muted)] tnum">
          <span className="font-fred font-semibold text-[var(--cyan)]" data-testid="scan-target-area">Scanning…</span>
          <span>{quick ? "Quick play" : "Full scan"}</span>
        </div>
        <div className="h-2 rounded-full bg-[rgba(255,244,234,.08)] overflow-hidden">
          <div className="h-full rounded-full bg-[var(--cyan)] transition-[width] duration-700" style={{ width: `${Math.min(96, 8 + n * 9)}%` }} />
        </div>
        {log.slice(-4, -1).map((l, i) => <span key={`${l.t}-${i}`} className={`text-[var(--muted)] opacity-80 ${l.who === "you" ? "font-human text-[18px] sm:text-[19px] leading-tight" : "text-[14px] sm:text-[15px]"}`}>{l.t}</span>)}
      </section>
    </Screen>
  );
}
