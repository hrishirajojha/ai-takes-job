import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Heart, Volume2, VolumeX } from "lucide-react";
import { desk } from "../../lib/desk3d";
import { useReducedMotion } from "../../lib/hooks";
import { setSoundOn, soundStore, sfx, unlockStore } from "../../lib/sound";

export const frame = (shot, lift = 0, liftPortrait = lift) => desk.setShot(shot, window.innerHeight > window.innerWidth ? liftPortrait : lift);

export const Screen = ({ testid, children, fit = false }) => (
  <main data-testid={testid} data-fit={fit || undefined} className="lp-screen relative z-10 h-[100dvh] overflow-hidden pt-[env(safe-area-inset-top,0px)] flex flex-col pointer-events-none">{children}</main>
);

export const SoundButton = () => {
  const on = useSyncExternalStore(soundStore.subscribe, soundStore.get);
  return (
    <button
      data-testid="sound-toggle-button"
      aria-label={on ? "Sound on. Turn off" : "Sound off. Turn on"}
      aria-pressed={on}
      onClick={() => { setSoundOn(!on); sfx.click(); if (!on) window.dispatchEvent(new Event("voice:replay")); }}
      className="pill !px-0 w-12"
    >
      {on ? <Volume2 size={20} /> : <VolumeX size={20} className="text-[var(--muted)]" />}
    </button>
  );
};

export const TopBar = ({ extra, testid = "top-bar" }) => (
  <header data-testid={testid} className="pointer-events-auto flex items-center justify-between gap-3 px-4 md:px-8 pt-4 md:pt-5">
    <span className="font-fred font-semibold text-[13px] min-[560px]:text-[15px] md:text-[17px] flex items-center gap-2 min-w-0" data-testid="wordmark">
      <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent)] shadow-[0_0_12px_var(--accent)] shrink-0" />
      <span className={`wordmark flex-col min-[560px]:flex-row min-[560px]:gap-[0.4em] leading-[1.1] min-w-0 ${extra ? "hidden min-[440px]:flex lp-hide" : "flex"}`}>
        <span className="whitespace-nowrap">Days Before AI</span>
        <span className="whitespace-nowrap text-[var(--accent)]">Takes Your Job</span>
      </span>
      {extra && <span className="sr-only min-[440px]:hidden">Days Before AI Takes Your Job</span>}
    </span>
    <div className="flex items-center gap-1.5 sm:gap-2 justify-end shrink-0">{extra}<SoundButton /></div>
  </header>
);

export const TapToHear = ({ className = "" }) => {
  const on = useSyncExternalStore(soundStore.subscribe, soundStore.get);
  const ready = useSyncExternalStore(unlockStore.subscribe, unlockStore.get);
  return on && !ready ? (
    <span data-testid="tap-to-hear-pill" className={`tap-hear inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] text-[#2A1608] px-3 py-1 text-[13px] font-extrabold shadow-[0_6px_18px_-6px_rgba(0,0,0,.7)] ${className}`}>
      <Volume2 size={14} /> Tap to hear them
    </span>
  ) : null;
};

export const Caption = ({ who, text, testid = "caption", small = false, bottom = false }) =>
  text ? (
    <div className={`cap-wrap fixed left-1/2 -translate-x-1/2 ${bottom ? "bottom-[calc(env(safe-area-inset-bottom,0px)+84px)]" : "top-[calc(env(safe-area-inset-top,0px)+76px)] md:top-[92px]"} z-20 w-max max-w-[min(92vw,560px)] pointer-events-none`} aria-live="polite">
      <div key={text} className={`caption fade${small ? " caption-sm" : ""}`} data-testid={testid}>
        {who && <span className="who" data-testid={`${testid}-speaker`}>{who}</span>}
        <span className="cap-text" data-testid={`${testid}-text`}>{text}</span>
      </div>
      <div className="flex justify-center mt-2"><TapToHear /></div>
    </div>
  ) : null;

export const Hearts = ({ filled, total = 3, size = 20, testid }) => (
  <span className="inline-flex gap-1" data-testid={testid} aria-label={`${filled} of ${total} hearts`}>
    {Array.from({ length: total }, (_, i) => (
      <Heart key={i} size={size} strokeWidth={2.4} className={i < filled ? "text-[#FF7FB0] fill-[#FF7FB0]" : "text-[#5A4E6E]"} />
    ))}
  </span>
);

export const QuickTag = () => (
  <span className="self-center inline-flex items-center gap-2 rounded-full bg-[rgba(124,224,181,.16)] text-[var(--mint)] px-3 py-1 text-[14px]" data-testid="quick-play-tag">
    <span className="font-fred font-semibold">Quick play</span> · based on job title only
  </span>
);

export const CountUp = ({ value, testid }) => {
  const reduced = useReducedMotion();
  const [n, setN] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (reduced) { setN(value); from.current = value; return undefined; }
    const a = from.current;
    const start = performance.now();
    let raf;
    const f = (now) => {
      const t = Math.max(0, Math.min(1, (now - start) / 900));
      setN(Math.round(a + (value - a) * t));
      if (t < 1) { raf = requestAnimationFrame(f); if (Math.random() < 0.3) sfx.tick(); }
    };
    raf = requestAnimationFrame(f);
    return () => { cancelAnimationFrame(raf); from.current = value; };
  }, [value, reduced]);
  return <span data-testid={testid}>{n.toLocaleString("en-US")}</span>;
};
