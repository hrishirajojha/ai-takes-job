import { preloadVoices } from "../../lib/voice";
import { LANDING_INTRO } from "../../lib/lines";
import { useEffect, useRef, useState } from "react";
import { sfx, unlockAudio } from "../../lib/sound";
import { music } from "../../lib/music";
import { desk } from "../../lib/desk3d";

export const clockedIn = () => { try { return sessionStorage.getItem("dbai-clocked") === "1"; } catch { return false; } };

// Dark office opening: the worker sleeps until the first tap/keypress turns the lamp on.
export default function ClockIn({ onDone }) {
  const [gone, setGone] = useState(false);
  const hint = useRef(null);
  const done = useRef(false);
  const phone = window.innerWidth < 640;

  useEffect(() => {
    desk.setAsleep(true);
    let raf;
    const loop = () => {
      const p = desk.lampScreen(), el = hint.current;
      if (el && p && !phone) { el.style.transform = `translate(${Math.round(Math.max(12, p.x - 40))}px, ${Math.round(p.y + 18)}px)`; el.style.opacity = "1"; }
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [phone]);

  const go = () => {
    if (done.current) return;
    done.current = true;
    unlockAudio(); sfx.click(); setTimeout(() => sfx.kachunk(), 40);
    setTimeout(() => preloadVoices(LANDING_INTRO.slice(0, 2).map(([who, text]) => ({ who, text }))), 200);
    music.start();
    desk.wake();
    setTimeout(() => sfx.chime(), 450);
    try { sessionStorage.setItem("dbai-clocked", "1"); } catch { /* private */ }
    setGone(true);
    setTimeout(onDone, 900);
  };
  useEffect(() => {
    const k = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  return (
    <div data-testid="lights-off-intro" onPointerDown={go} role="button" aria-label="Tap the lamp to start your shift" tabIndex={0}
      className={`fixed inset-0 z-40 cursor-pointer ${gone ? "pointer-events-none" : ""}`}>
      <span ref={hint} data-testid="lamp-hint"
        className={`lamp-hint fixed z-40 rounded-full bg-[rgba(26,20,38,.85)] border border-[rgba(255,196,107,.5)] text-[var(--fg)] px-4 py-2 text-[14px] sm:text-[15px] font-extrabold whitespace-nowrap transition-opacity duration-300 ${phone ? "left-1/2 -translate-x-1/2 bottom-[calc(env(safe-area-inset-bottom,0px)+28px)]" : "left-0 top-0 opacity-0"} ${gone ? "!opacity-0" : ""}`}>
        Tap the lamp to start your shift
      </span>
    </div>
  );
}
