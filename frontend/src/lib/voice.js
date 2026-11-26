import axios from "axios";
import { getCtx, setDuck, soundStore, unlockStore } from "./sound";
import { desk } from "./desk3d";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const clips = new Map();
const key = (l) => `${l.who}|${l.text}`;
let cur = null;
let token = 0;

const fetchClip = (id) => (id ? fetch(`${API}/voice/${id}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)) : Promise.resolve(null));

let pending = [];
soundStore.subscribe(() => {
  if (!soundStore.get()) stopVoice();
  else if (pending.length) { const p = pending; pending = []; prepareVoices(p); }
});

export const prepareVoices = (lines) => {
  if (!soundStore.get()) { pending = [...pending, ...lines].slice(-40); return; }
  const need = lines.filter((l) => l?.text?.trim() && !clips.has(key(l)));
  if (!need.length) return;
  const uniq = [...new Map(need.map((l) => [key(l), l])).values()];
  for (let s = 0; s < uniq.length; s += 16) {
    const part = uniq.slice(s, s + 16);
    const req = axios.post(`${API}/voice/batch`, { lines: part.map(({ who, text }) => ({ who, text })) }).then((r) => r.data.clips).catch(() => []);
    part.forEach((l, i) => clips.set(key(l), req.then((c) => fetchClip(c[i])).catch(() => null)));
  }
};

export const stopVoice = () => {
  token++;
  if (cur) { try { cur.src.stop(); } catch { /* already stopped */ } cur = null; }
  setDuck(1); desk.setMouth(0);
};

const wait = (ms) => new Promise((r) => setTimeout(() => r(null), ms));

// Plays a line; resolves with its duration in seconds (0 = silent: sound off, failed or slower than 4s).
export const playVoice = async (line, { rate = 1, robot = false, noInterrupt = false } = {}) => {
  if (noInterrupt && cur) return 0;
  stopVoice();
  const my = token;
  if (!soundStore.get() || !unlockStore.get() || !line?.text) return 0;
  if (!clips.has(key(line))) prepareVoices([line]);
  const [buf] = await Promise.all([Promise.race([clips.get(key(line)), wait(4000)]), line.who === "you" ? wait(200) : null]);
  const ctx = getCtx();
  if (!buf || !ctx || my !== token || !soundStore.get()) return 0;
  let audio;
  try { audio = await ctx.decodeAudioData(buf.slice(0)); } catch { return 0; }
  if (my !== token) return 0;
  const src = ctx.createBufferSource();
  src.buffer = audio; src.playbackRate.value = rate;
  const out = ctx.createGain(); out.gain.value = 0.95;
  const an = ctx.createAnalyser(); an.fftSize = 512;
  if (robot) {
    const dry = ctx.createGain(); dry.gain.value = 0.8;
    const wet = ctx.createGain(); wet.gain.value = 0;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 55;
    const depth = ctx.createGain(); depth.gain.value = 0.35;
    lfo.connect(depth).connect(wet.gain); lfo.start();
    src.connect(dry).connect(out); src.connect(wet).connect(out);
    src.onended = () => lfo.stop();
  } else src.connect(out);
  out.connect(an).connect(ctx.destination);
  const data = new Uint8Array(an.fftSize);
  const loop = () => {
    if (my !== token) return;
    an.getByteTimeDomainData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i++) { const v = (data[i] - 128) / 128; sum += v * v; }
    desk.setMouth(Math.min(1, Math.sqrt(sum / data.length) * 4));
    requestAnimationFrame(loop);
  };
  cur = { src };
  setDuck(0.4);
  src.onended = ((prev) => () => { prev?.(); if (my === token) { cur = null; setDuck(1); desk.setMouth(0); } })(src.onended);
  src.start(); loop();
  return audio.duration / rate;
};
