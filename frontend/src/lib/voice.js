import axios from "axios";
import { fastStore, getCtx, getVoiceEl, setDuck, soundStore, unlockStore } from "./sound";
import { desk } from "./desk3d";
import { music } from "./music";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const BASE_RATE = 1.12;
const clips = new Map();
export const plain = (t = "") => t.replace(/\*/g, "");
const key = (l) => `${l.who}|${plain(l.text)}`;
let token = 0;
let graph = null;

// Karaoke timing for the line currently voiced.
let prog = { text: "", t0: 0, dur: 0 };
export const voiceProgress = () => prog;

const fetchClip = (id) => (id ? fetch(`${API}/voice/${id}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)) : Promise.resolve(null));

let pending = [];
soundStore.subscribe(() => {
  if (!soundStore.get()) stopVoice();
  else if (pending.length) { const p = pending; pending = []; prepareVoices(p); }
});

export const prepareVoices = (lines) => {
  if (!soundStore.get()) { pending = [...pending, ...lines].slice(-60); return; }
  const need = lines.filter((l) => l?.text?.trim() && !clips.has(key(l)));
  const uniq = [...new Map(need.map((l) => [key(l), l])).values()];
  for (let s = 0; s < uniq.length; s += 16) {
    const part = uniq.slice(s, s + 16);
    const req = axios.post(`${API}/voice/batch`, { lines: part.map(({ who, text }) => ({ who, text: plain(text) })) }).then((r) => r.data.clips).catch(() => []);
    part.forEach((l, i) => clips.set(key(l), req.then((c) => fetchClip(c[i])).catch(() => null)));
  }
};

const teardown = () => {
  if (!graph) return;
  const { el, url, nodes } = graph;
  graph = null;
  try { el.pause(); } catch { /* noop */ }
  nodes.forEach((n) => { try { n.disconnect(); } catch { /* noop */ } try { n.stop?.(); } catch { /* noop */ } });
  if (url) URL.revokeObjectURL(url);
};

export const stopVoice = () => {
  token++;
  teardown();
  prog = { text: "", t0: 0, dur: 0 };
  setDuck(1); desk.setMouth(0); music.duck(false);
};

const wait = (ms) => new Promise((r) => setTimeout(() => r(null), ms));

export const speedFactor = () => BASE_RATE * (fastStore.get() ? 2 : 1);

// Plays a line; resolves with its duration in seconds (0 = silent: sound off, locked, failed or slower than 4s).
export const playVoice = async (line, { rate = 1, robot = false, noInterrupt = false } = {}) => {
  if (noInterrupt && graph) return 0;
  stopVoice();
  const my = token;
  if (!soundStore.get() || !unlockStore.get() || !line?.text) return 0;
  if (!clips.has(key(line))) prepareVoices([line]);
  const buf = await Promise.race([clips.get(key(line)), wait(4000)]);
  const ctx = getCtx(), { el, src } = getVoiceEl();
  if (!buf || !ctx || !el || !src || my !== token || !soundStore.get()) return 0;
  const url = URL.createObjectURL(new Blob([buf], { type: "audio/mpeg" }));
  el.src = url;
  const pitchy = line.who === "tool";
  el.preservesPitch = !pitchy; el.mozPreservesPitch = !pitchy; el.webkitPreservesPitch = !pitchy;
  const r = rate * speedFactor();
  const ok = await new Promise((res) => {
    const done = (v) => { el.onloadedmetadata = null; el.onerror = null; res(v); };
    el.onloadedmetadata = () => done(true); el.onerror = () => done(false);
    el.load(); setTimeout(() => done(el.readyState >= 1), 3000);
  });
  if (!ok || my !== token || !Number.isFinite(el.duration)) { URL.revokeObjectURL(url); return 0; }
  el.playbackRate = r; el.defaultPlaybackRate = r;
  const out = ctx.createGain(); out.gain.value = 0.95;
  const an = ctx.createAnalyser(); an.fftSize = 512;
  const nodes = [out, an];
  if (robot) {
    const dry = ctx.createGain(); dry.gain.value = 0.8;
    const wet = ctx.createGain(); wet.gain.value = 0;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 55;
    const depth = ctx.createGain(); depth.gain.value = 0.35;
    lfo.connect(depth).connect(wet.gain); lfo.start();
    src.connect(dry).connect(out); src.connect(wet).connect(out);
    nodes.push(dry, wet, lfo, depth);
  } else src.connect(out);
  out.connect(an).connect(ctx.destination);
  graph = { el, url, nodes: [src, ...nodes] };
  const data = new Uint8Array(an.fftSize);
  const loop = () => {
    if (my !== token) return;
    an.getByteTimeDomainData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i++) { const v = (data[i] - 128) / 128; sum += v * v; }
    desk.setMouth(Math.min(1, Math.sqrt(sum / data.length) * 4));
    requestAnimationFrame(loop);
  };
  el.onended = () => { if (my === token) { teardown(); setDuck(1); desk.setMouth(0); music.duck(false); prog = { text: "", t0: 0, dur: 0 }; } };
  setDuck(0.4); music.duck(true);
  try { await el.play(); } catch { if (my === token) teardown(); return 0; }
  const dur = el.duration / r;
  prog = { text: plain(line.text), t0: performance.now(), dur };
  loop();
  return dur;
};
