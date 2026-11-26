// Generated cozy lo-fi loop (Web Audio). Set MUSIC_FILE to a licensed loop URL to use that instead.
import { getCtx, soundStore } from "./sound";

export const MUSIC_FILE = null;
const BPM = 80, BEAT = 60 / BPM, BAR = BEAT * 4;
const NORMAL = 0.6, DUCKED = 0.25;
// Fmaj7 - Em7 - Dm7 - Cmaj7 (as MIDI notes) with bass roots
const CHORDS = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]];
const ROOTS = [41, 40, 38, 36];
const MODES = {
  lofi: { cut: 2600, drums: 1, hat: 0.5, arp: 0, tick: 0 },
  calm: { cut: 2200, drums: 0.8, hat: 0.4, arp: 0, tick: 0 },
  scan: { cut: 700, drums: 0.7, hat: 0.2, arp: 0, tick: 1, sweep: true },
  reveal: { cut: 1800, drums: 0, hat: 0, arp: 0, tick: 0 },
  power: { cut: 4200, drums: 1.15, hat: 0.7, arp: 1, tick: 0 },
};
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

let on = (() => { try { return sessionStorage.getItem("dbai-music") !== "off"; } catch { return true; } })();
const subs = new Set();
export const musicStore = { get: () => on, subscribe: (f) => { subs.add(f); return () => subs.delete(f); } };

let ctx, bus, lp, drumBus, timer, nextT = 0, step = 0, mode = MODES.lofi, modeName = "lofi", ducked = false, crackle, fileEl;
const want = () => on && soundStore.get() && !document.hidden;
const level = () => (want() ? (ducked ? DUCKED : NORMAL) * 0.32 : 0);

const noiseBuf = (sec) => {
  const n = ctx.sampleRate * sec, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return b;
};
let nb;
const env = (g, t, a, peak, dec) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dec); };

const epiano = (m, t, dur, vol) => {
  const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
  o.type = "sine"; o2.type = "triangle"; o.frequency.value = hz(m); o2.frequency.value = hz(m) * 2.001;
  const g2 = ctx.createGain(); g2.gain.value = 0.18;
  o.connect(g); o2.connect(g2).connect(g); g.connect(bus);
  env(g, t, 0.02, vol, t + dur); o.start(t); o2.start(t); o.stop(t + dur + 0.1); o2.stop(t + dur + 0.1);
};
const bass = (m, t, dur) => {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "triangle"; o.frequency.value = hz(m);
  o.connect(g).connect(bus); env(g, t, 0.03, 0.5, t + dur); o.start(t); o.stop(t + dur + 0.1);
};
const kick = (t, v) => {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
  o.connect(g).connect(drumBus); env(g, t, 0.005, 0.9 * v, t + 0.32); o.start(t); o.stop(t + 0.4);
};
const hiss = (t, v, f, dec, type = "highpass") => {
  const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = nb; fl.type = type; fl.frequency.value = f; s.connect(fl).connect(g).connect(drumBus);
  env(g, t, 0.003, v, t + dec); s.start(t, Math.random()); s.stop(t + dec + 0.05);
};

const schedule = () => {
  if (nextT < ctx.currentTime - 0.05) nextT = ctx.currentTime + 0.05;
  for (let n = 0; n < 8 && nextT < ctx.currentTime + 0.3; n++) {
    const t = nextT, s16 = step % 16, bar = Math.floor(step / 16) % 4, ch = CHORDS[bar];
    const swing = s16 % 2 ? BEAT * 0.07 : 0;
    if (s16 === 0) { ch.forEach((m, i) => epiano(m, t + i * 0.012, BAR * 0.95, 0.12)); bass(ROOTS[bar], t, BEAT * 1.8); }
    if (s16 === 10) bass(ROOTS[bar] + 7, t, BEAT * 1.2);
    if (mode.drums) {
      if (s16 === 0 || s16 === 7 || s16 === 10) kick(t, mode.drums);
      if (s16 === 4 || s16 === 12) hiss(t, 0.28 * mode.drums, 1800, 0.18, "bandpass");
      if (s16 % 2 === 0) hiss(t + swing, 0.06 * mode.hat, 7000, 0.05);
    }
    if (mode.tick) hiss(t, 0.09, 9000, 0.03);
    if (mode.arp && s16 % 2 === 0) epiano(ch[(s16 / 2) % 4] + 12, t + swing, BEAT * 0.45, 0.05);
    nextT += BEAT / 4; step++;
  }
};

const build = () => {
  ctx = getCtx();
  if (!ctx) return false;
  bus = ctx.createGain(); lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = mode.cut; lp.Q.value = 0.7;
  drumBus = ctx.createGain(); drumBus.gain.value = 0.7; drumBus.connect(bus);
  const master = ctx.createGain(); master.gain.value = 0; bus.connect(lp).connect(master).connect(ctx.destination);
  bus.master = master;
  nb = noiseBuf(2);
  crackle = ctx.createBufferSource(); const cb = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), d = cb.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() < 0.0009 ? (Math.random() * 2 - 1) * 0.8 : (Math.random() * 2 - 1) * 0.012;
  crackle.buffer = cb; crackle.loop = true; const cg = ctx.createGain(); cg.gain.value = 0.5; crackle.connect(cg).connect(master); crackle.start();
  if (MUSIC_FILE) {
    fileEl = new Audio(MUSIC_FILE); fileEl.loop = true; fileEl.crossOrigin = "anonymous";
    ctx.createMediaElementSource(fileEl).connect(bus); fileEl.play().catch(() => {});
  }
  return true;
};

const apply = (ramp = 0.15) => {
  if (!bus) return;
  const t = ctx.currentTime;
  bus.master.gain.cancelScheduledValues(t); bus.master.gain.setTargetAtTime(level(), t, ramp / 3);
  const run = want();
  if (run && !timer && !MUSIC_FILE) { nextT = ctx.currentTime + 0.05; timer = setInterval(schedule, 80); }
  if (!run && timer) { clearInterval(timer); timer = null; }
  if (fileEl) { if (run) fileEl.play().catch(() => {}); else fileEl.pause(); }
};

export const music = {
  start() { if (!bus && !build()) return; apply(1); },
  setMode(name) {
    if (!MODES[name] || name === modeName) return;
    modeName = name; mode = MODES[name];
    if (!bus) return;
    const t = ctx.currentTime;
    lp.frequency.cancelScheduledValues(t);
    if (mode.sweep) { lp.frequency.setTargetAtTime(500, t, 0.3); lp.frequency.linearRampToValueAtTime(1600, t + 12); }
    else lp.frequency.setTargetAtTime(mode.cut, t, 0.33);
  },
  duck(v) { if (ducked !== v) { ducked = v; apply(0.15); } },
  sting() {
    if (!bus || !want()) return;
    const t = ctx.currentTime;
    [[50, 0], [49, 0.28], [41, 0.62]].forEach(([m, d], i) => {
      [0, 12].forEach((o) => { const x = ctx.createOscillator(), g = ctx.createGain(); x.type = "sawtooth"; x.frequency.value = hz(m + o); x.connect(g).connect(lp); env(g, t + d, 0.01, i === 2 ? 0.22 : 0.15, t + d + (i === 2 ? 1.3 : 0.25)); x.start(t + d); x.stop(t + d + 1.5); });
    });
    kick(t + 0.62, 1.3);
  },
};

export const setMusicOn = (v) => { on = v; try { sessionStorage.setItem("dbai-music", v ? "on" : "off"); } catch { /* private */ } subs.forEach((f) => f()); apply(0.4); };
soundStore.subscribe(() => apply(0.3));
document.addEventListener("visibilitychange", () => apply(0.2));
