import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useReducedMotion } from "../../lib/hooks";
import { setSoundOn, soundStore, sfx } from "../../lib/sound";

export const Frame = ({ children, tint = "", testid, className = "" }) => (
  <div className="min-h-screen p-2.5 md:p-6" style={{ background: "#15151C" }}>
    <div className={`crt ${tint} ${className}`} data-testid={testid}>
      {children}
      <div className="vignette" />
      <div className="scan" />
    </div>
  </div>
);

const SPEAKER = "M1 3h2v4h-2zM3 2h1v6h-1zM4 1h1v8h-1z";
const WAVES = "M6 3h1v4h-1zM8 1h1v8h-1z";
const MUTE = "M6 3h1v1h-1zM8 3h1v1h-1zM7 4h1v1h-1zM6 5h1v1h-1zM8 5h1v1h-1z";

export const SoundButton = () => {
  const on = useSyncExternalStore(soundStore.subscribe, soundStore.get);
  return (
    <button
      data-testid="sound-toggle-button"
      aria-label={on ? "Sound on. Turn off" : "Sound off. Turn on"}
      aria-pressed={on}
      onClick={() => { setSoundOn(!on); sfx.click(); }}
      className="w-11 h-11 -my-2 flex items-center justify-center"
      style={{ color: on ? "#FFEC27" : "#C2C3C7" }}
    >
      <svg width="26" height="26" viewBox="0 0 10 10" shapeRendering="crispEdges" aria-hidden="true">
        <path d={SPEAKER} fill="currentColor" />
        <path d={on ? WAVES : MUTE} fill={on ? "currentColor" : "#FF004D"} />
      </svg>
    </button>
  );
};

export const Hud = ({ items, testid, extra }) => (
  <div className="font-ps text-[13px] md:text-[15px] flex flex-wrap justify-between items-center gap-x-6 gap-y-2" data-testid={testid}>
    {items.map(([k, v], i) => (
      <span key={i} data-testid={`${testid}-item-${i}`}>
        {k && <span className="text-[#FF004D]">{k}</span>} {v}
      </span>
    ))}
    <span className="flex items-center gap-3">{extra}<SoundButton /></span>
  </div>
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
      const t = Math.min(1, (now - start) / 900);
      setN(Math.round(a + (value - a) * t));
      if (t < 1) { raf = requestAnimationFrame(f); if (Math.random() < 0.3) sfx.tick(); }
    };
    raf = requestAnimationFrame(f);
    return () => { cancelAnimationFrame(raf); from.current = value; };
  }, [value, reduced]);
  return <span data-testid={testid}>{n}</span>;
};
