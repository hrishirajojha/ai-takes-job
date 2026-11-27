import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Heart, Music, Volume2, VolumeX } from "lucide-react";
import { desk } from "../../lib/desk3d";
import { useReducedMotion } from "../../lib/hooks";
import { fastStore, setFast, setSoundOn, soundStore, sfx } from "../../lib/sound";
import { voiceProgress } from "../../lib/voice";
import { musicStore, setMusicOn } from "../../lib/music";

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

export const MusicButton = () => {
  const on = useSyncExternalStore(musicStore.subscribe, musicStore.get);
  return (
    <button data-testid="music-toggle-button" aria-label={on ? "Music on. Turn off" : "Music off. Turn on"} aria-pressed={on} onClick={() => { setMusicOn(!on); sfx.click(); }} className="pill !px-0 w-12">
      <Music size={18} className={on ? "" : "text-[var(--muted)] opacity-50"} />
    </button>
  );
};

export const SpeedButton = () => {
  const fast = useSyncExternalStore(fastStore.subscribe, fastStore.get);
  return (
    <button data-testid="speed-toggle-button" aria-label={fast ? "Normal speech speed" : "Double speech speed"} aria-pressed={fast} onClick={() => { setFast(!fast); sfx.click(); }}
      className={`pill !px-0 w-12 !font-['Exo_2',system-ui,sans-serif] !font-extrabold !text-[15px] !tracking-normal ${fast ? "!border-[var(--accent)] text-[var(--accent)]" : "text-[var(--muted)]"}`}>2×</button>
  );
};

export const TopBar = ({ extra, testid = "top-bar" }) => (
  <header data-testid={testid} className={`pointer-events-auto flex items-center justify-between ${extra ? "gap-2 px-3 min-[400px]:px-4" : "gap-3 px-4"} md:px-8 pt-4 md:pt-5`}>
    <span className="font-fred font-semibold text-[13px] min-[560px]:text-[15px] md:text-[17px] flex items-center gap-2 min-w-0 overflow-hidden" data-testid="wordmark">
      <span className={`w-2.5 h-2.5 rounded-full bg-[var(--accent)] shadow-[0_0_12px_var(--accent)] shrink-0 ${extra ? "hidden min-[440px]:block" : ""}`} />
      <span className={`wordmark flex-col min-[560px]:flex-row min-[560px]:gap-[0.4em] leading-[1.1] min-w-0 ${extra ? "hidden min-[440px]:flex lp-hide" : "flex"}`}>
        <span className="whitespace-nowrap">Days Before AI</span>
        <span className="whitespace-nowrap text-[var(--accent)]">Takes Your Job</span>
      </span>
      {extra && <span className="sr-only min-[440px]:hidden">Days Before AI Takes Your Job</span>}
    </span>
    <div className={`flex items-center ${extra ? "gap-1 min-[400px]:gap-1.5" : "gap-1.5"} sm:gap-2 justify-end shrink-0`}>{extra}<SpeedButton /><MusicButton /><SoundButton /></div>
  </header>
);

const parseWords = (text) => {
  let on = false;
  return String(text).split(/\s+/).filter(Boolean).map((w) => {
    const open = w.startsWith("*"), close = /\*[.,!?…]*$/.test(w) && (w.length > 1 || !open);
    if (open) on = true;
    const word = { w: w.replace(/\*/g, ""), hot: on };
    if (close) on = false;
    return word;
  });
};

const useBubble = (ref, tailRef, who, name, place) => {
  useEffect(() => {
    let raf;
    const loop = () => {
      const el = ref.current, tail = tailRef.current;
      if (el) {
        const W = window.innerWidth, H = window.innerHeight, w = el.offsetWidth, h = el.offsetHeight, minTop = W < 560 ? 64 : 76;
        const a = desk.headAnchor(who, name);
        let x, y, tx = w / 2, side = "down";
        if (!a || a.x < -40 || a.x > W + 40 || a.cy < 0 || a.cy > H) { x = (W - w) / 2; y = minTop; side = "none"; }
        else if (place === "side" && W >= 560) {
          // Beside the speaker, on the side away from the floating items, a little below head height.
          const right = a.x < W / 2;
          x = right ? a.x + a.r + 14 : a.x - a.r - 14 - w; x = Math.min(Math.max(x, 8), W - 8 - w);
          y = Math.min(Math.max(a.cy + a.r * 0.4 - h / 2, minTop), H - h - 8); side = right ? "left" : "right";
        } else if (a.y - h - 16 >= minTop) { x = Math.min(Math.max(a.x - w / 2, 8), W - 8 - w); y = a.y - h - 16; tx = Math.min(Math.max(a.x - x, 22), w - 22); }
        else {
          const right = a.x < W / 2;
          x = right ? a.x + a.r + 14 : a.x - a.r - 14 - w; x = Math.min(Math.max(x, 8), W - 8 - w);
          y = Math.min(Math.max(a.cy - a.r * 0.6 - h / 2, minTop), H - h - 8); side = right ? "left" : "right";
          if ((right && x < a.x) || (!right && x + w > a.x)) { x = (W - w) / 2; y = minTop; side = "none"; }
        }
        el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
        el.style.opacity = "1";
        if (tail) { tail.dataset.side = side; tail.style.left = side === "down" ? `${Math.round(tx)}px` : ""; }
      }
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [ref, tailRef, who, name, place]);
};

const Karaoke = ({ text, live = false }) => {
  const reduced = useReducedMotion();
  const words = useMemo(() => parseWords(text), [text]);
  const [shown, setShown] = useState(live && !reduced ? 0 : words.length);
  useEffect(() => {
    const flat = text.replace(/\*/g, "");
    const total = words.reduce((n, x) => n + x.w.length + 1, 0), cum = [];
    words.reduce((n, x, i) => { cum[i] = n / total; return n + x.w.length + 1; }, 0);
    let raf;
    if (!live || reduced) { setShown(words.length); return undefined; }
    const loop = () => {
      const v = voiceProgress();
      if (v.text === flat && v.dur) {
        const p = (performance.now() - v.t0) / (v.dur * 1000);
        setShown(cum.filter((c) => c <= p * 1.05 + 0.001).length);
        if (p >= 1) return;
      } else { setShown(words.length); return; }
      raf = requestAnimationFrame(loop);
    };
    loop();
    const stop = setTimeout(() => cancelAnimationFrame(raf), 20000);
    return () => { cancelAnimationFrame(raf); clearTimeout(stop); };
  }, [text, words, reduced, live]); // eslint-disable-line react-hooks/exhaustive-deps
  return words.map((x, i) => (
    <span key={i} className={`kw${i < shown ? " kw-on" : ""}${x.hot ? " text-[var(--accent)]" : ""}`}>{x.w}{i < words.length - 1 ? " " : ""}</span>
  ));
};

// Creativo has no glyphs for these (it shows a watermark), so human display text swaps them; TTS text is untouched.
export const humanSafe = (t = "") => String(t).replace(/…/g, "...").replace(/[–—]/g, "-").replace(/∞/g, "forever");

export const Caption = ({ line, who, text, fallback, testid = "caption", small = false, place }) => {
  const ref = useRef(null), tailRef = useRef(null);
  const speaker = line?.who || "bot", name = line?.name || who || "The AI";
  const raw = line?.text || text || fallback;
  const body = speaker === "you" && raw ? humanSafe(raw) : raw;
  useBubble(ref, tailRef, speaker, line?.who === "tool" ? line.name : null, place);
  if (!body) return null;
  return (
    <div ref={ref} className="bubble-wrap fixed left-0 top-0 z-20 w-max max-w-[min(86vw,420px)] pointer-events-none opacity-0" aria-live="polite">
      <div key={body.replace(/\*/g, "")} className={`caption bubble fade${small ? " caption-sm" : ""}${place === "side" ? " caption-1l" : ""}`} data-testid={testid} data-speaker={speaker}>
        <span className="who" data-testid={`${testid}-speaker`}>{name}</span>
        <span className="cap-text" data-testid={`${testid}-text`} data-karaoke={line?.karaoke ? "1" : "0"} data-at={line?.at ? Math.round(line.at) : undefined} aria-label={body.replace(/\*/g, "")}><Karaoke text={body} live={!!line?.karaoke} /></span>
        <span ref={tailRef} className="bubble-tail" aria-hidden="true" />
      </div>
    </div>
  );
};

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
