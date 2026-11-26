import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import { sfx, unlockAudio } from "../../lib/sound";
import { music } from "../../lib/music";

export const clockedIn = () => { try { return sessionStorage.getItem("dbai-clocked") === "1"; } catch { return false; } };

export default function ClockIn({ onDone }) {
  const [leaving, setLeaving] = useState(false);
  const btn = useRef(null);
  const go = () => {
    if (leaving) return;
    unlockAudio(); sfx.kachunk(); music.start();
    try { sessionStorage.setItem("dbai-clocked", "1"); } catch { /* private */ }
    setLeaving(true);
    setTimeout(onDone, 400);
  };
  useEffect(() => {
    btn.current?.focus();
    const k = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });
  return (
    <div data-testid="clock-in-screen" className={`fixed inset-0 z-40 flex items-center justify-center bg-[rgba(8,5,14,.4)] transition-opacity duration-[400ms] ${leaving ? "opacity-0 pointer-events-none" : "opacity-100"}`}>
      <div className="glass rise mx-4 max-w-[520px] w-full rounded-[28px] px-6 py-8 sm:px-10 sm:py-10 flex flex-col items-center text-center gap-4">
        <h1 className="font-fred text-[28px] sm:text-[40px] leading-[1.1]" data-testid="clock-in-title">Days Before AI <span className="text-[var(--accent)]">Takes Your Job</span></h1>
        <p className="text-[16px] sm:text-[18px] text-[var(--muted)]" data-testid="clock-in-subtitle">Your shift is about to start.</p>
        <button ref={btn} onClick={go} data-testid="clock-in-button" className="pill pill-primary clock-glow mt-2 !min-h-[64px] !px-10 !text-[20px]">
          Clock in <Play size={20} className="fill-current" />
        </button>
      </div>
    </div>
  );
}
