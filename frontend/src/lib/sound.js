let ctx = null;
let on = (() => { try { return sessionStorage.getItem("dbai-sound") !== "off"; } catch { return true; } })();
let unlocked = false;
let duck = 1;
let unlockedAt = 0;
let readyRes;
const ready = new Promise((r) => { readyRes = r; });
// Resolves once the AudioContext is running after the first gesture.
export const audioReady = () => ready;
export const sinceUnlock = () => (unlocked ? performance.now() - unlockedAt : 0);
export const setDuck = (v) => { duck = v; };
export const getCtx = () => ctx;
// Small pool of voice elements unlocked in the first gesture; each line takes a free one and releases it after "ended".
const voicePool = [];
export const takeVoiceEl = () => { const v = voicePool.find((x) => !x.busy); if (v) v.busy = true; return v || null; };
export const releaseVoiceEl = (v) => { if (v) v.busy = false; };

let fast = (() => { try { return sessionStorage.getItem("dbai-fast") === "1"; } catch { return false; } })();
const fsubs = new Set();
export const fastStore = { get: () => fast, subscribe: (f) => { fsubs.add(f); return () => fsubs.delete(f); } };
export const setFast = (v) => { fast = v; try { sessionStorage.setItem("dbai-fast", v ? "1" : "0"); } catch { /* private */ } fsubs.forEach((f) => f()); };

const subs = new Set();
export const soundStore = {
  get: () => on,
  subscribe: (f) => { subs.add(f); return () => subs.delete(f); },
};

export const unlockStore = {
  get: () => unlocked,
  subscribe: (f) => { subs.add(f); return () => subs.delete(f); },
};

export const setSoundOn = (v) => {
  on = v;
  try { sessionStorage.setItem("dbai-sound", v ? "on" : "off"); } catch { /* private mode */ }
  subs.forEach((f) => f());
  if (ctx && ctx.state === "suspended") ctx.resume();
};

// Half a second of silence; looping it keeps iOS in "playback" mode so the silent switch doesn't mute Web Audio.
const silentWav = () => {
  const n = 4000, b = new ArrayBuffer(44 + n * 2), v = new DataView(b);
  const w = (o, str) => [...str].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); w(8, "WAVE"); w(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
  v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  w(36, "data"); v.setUint32(40, n * 2, true);
  return URL.createObjectURL(new Blob([b], { type: "audio/wav" }));
};

const EVENTS = ["pointerdown", "keydown", "touchstart", "click"];
const unlock = () => {
  if (ctx && voicePool.length) return;
  EVENTS.forEach((e) => window.removeEventListener(e, unlock, true));
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { /* unsupported */ }
  try {
    const el = new Audio(silentWav()); el.loop = true; el.setAttribute("playsinline", ""); el.play().catch(() => {});
  } catch { /* no audio element */ }
  ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
  for (let i = 0; i < 4; i++) {
    try {
      const el = new Audio(); el.setAttribute("playsinline", ""); el.preload = "auto";
      el.src = silentWav(); el.play().catch(() => {});
      voicePool.push({ el, src: ctx.createMediaElementSource(el), busy: false });
    } catch { break; }
  }
  const b = ctx.createBuffer(1, 1, 22050), src = ctx.createBufferSource();
  src.buffer = b; src.connect(ctx.destination); src.start(0);
  const done = () => setTimeout(() => { unlocked = true; unlockedAt = performance.now(); readyRes(); subs.forEach((f) => f()); }, 0);
  const check = () => (ctx.state === "running" ? done() : setTimeout(() => ctx.resume().finally(check), 50));
  ctx.state === "running" ? done() : ctx.resume().then(check).catch(check);
};
EVENTS.forEach((e) => window.addEventListener(e, unlock, true));
export const unlockAudio = () => { if (!unlocked) unlock(); return ready; };

const tone = (f, start, dur, vol = 0.05, f2 = null, type = "triangle") => {
  const t = ctx.currentTime + start;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.linearRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(vol * duck, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
};

const noise = (start, dur, vol, f1, f2) => {
  const t = ctx.currentTime + start, n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = b; bp.type = "bandpass"; bp.Q.value = 2; bp.frequency.setValueAtTime(f1, t); bp.frequency.linearRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(vol * duck, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(bp).connect(g).connect(ctx.destination); src.start(t);
};

const play = (fn) => () => { if (on && ctx) fn(); };

export const sfx = {
  coin: play(() => { tone(988, 0, 0.08); tone(1319, 0.08, 0.35); }),
  nom: play(() => { tone(260, 0, 0.09, 0.06, 140); tone(200, 0.1, 0.09, 0.06, 90); }),
  alarm: play(() => { [0, 0.22, 0.44].forEach((s) => { tone(880, s, 0.1, 0.04); tone(620, s + 0.11, 0.1, 0.04); }); }),
  jackpot: play(() => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.14, 0.05)); }),
  levelup: play(() => { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.06, 0.1, 0.05)); tone(1568, 0.32, 0.25, 0.04); }),
  laugh: play(() => { [0, 1, 2, 3, 4].forEach((i) => { tone(440 - i * 25, i * 0.17, 0.09, 0.06, 330 - i * 25); tone(520 - i * 25, i * 0.17 + 0.05, 0.05, 0.03); }); }),
  thud: play(() => { tone(120, 0, 0.22, 0.12, 60, "sine"); tone(70, 0.02, 0.25, 0.1, 45, "square"); }),
  chime: play(() => { tone(1568, 0, 0.18, 0.04, null, "sine"); tone(2093, 0.08, 0.32, 0.03, null, "sine"); }),
  click: play(() => tone(1400, 0, 0.04, 0.03)),
  scratch: play(() => { noise(0, 0.12, 0.05, 2400, 600); noise(0.13, 0.16, 0.05, 900, 3000); }),
  badum: play(() => { tone(150, 0, 0.12, 0.07, 90, "sine"); tone(150, 0.16, 0.12, 0.07, 90, "sine"); noise(0.34, 0.5, 0.035, 7000, 9000); }),
  whistle: play(() => { tone(500, 0, 0.55, 0.035, 1500, "sine"); }),
  kaching: play(() => { noise(0, 0.06, 0.04, 3000, 3000); tone(2093, 0.06, 0.25, 0.04, null, "square"); tone(2637, 0.12, 0.4, 0.035, null, "sine"); }),
  kachunk: play(() => { noise(0, 0.05, 0.12, 1800, 900); tone(90, 0.02, 0.16, 0.14, 50, "square"); noise(0.13, 0.08, 0.1, 2600, 1200); tone(160, 0.14, 0.1, 0.08, 80, "square"); }),
  flash: play(() => { tone(1800, 0, 0.06, 0.025, 2600, "square"); }),
  tick: play(() => tone(1900, 0, 0.015, 0.015)),
  beep: play(() => { tone(880, 0, 0.09, 0.03, null, "square"); tone(660, 0.12, 0.14, 0.03, null, "square"); }),
};

