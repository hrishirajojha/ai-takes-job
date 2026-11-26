let ctx = null;
let on = false;
let duck = 1;
export const setDuck = (v) => { duck = v; };
export const getCtx = () => ctx;

const subs = new Set();
export const soundStore = {
  get: () => on,
  subscribe: (f) => { subs.add(f); return () => subs.delete(f); },
};

export const setSoundOn = (v) => {
  on = v;
  try { sessionStorage.setItem("dbai-sound", v ? "on" : "off"); } catch { /* private mode */ }
  subs.forEach((f) => f());
  if (v && !ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx && ctx.state === "suspended") ctx.resume();
};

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
  tick: play(() => tone(1900, 0, 0.015, 0.015)),
};

// Session memory + ?sound=on: audio unlocks on the first tap anywhere.
const wants = (() => { try { return new URLSearchParams(window.location.search).get("sound") === "on" || sessionStorage.getItem("dbai-sound") === "on"; } catch { return false; } })();
if (wants) {
  const unlock = () => { window.removeEventListener("pointerdown", unlock, true); if (!on) { setSoundOn(true); window.dispatchEvent(new Event("voice:replay")); } };
  window.addEventListener("pointerdown", unlock, true);
}
