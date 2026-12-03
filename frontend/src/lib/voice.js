import axios from "axios";
import { audioReady, fastStore, getCtx, releaseVoiceEl, setDuck, sinceUnlock, soundStore, takeVoiceEl, unlockStore } from "./sound";
import { desk } from "./desk3d";
import { music } from "./music";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const BASE_RATE = 1.12;
const READY_MS = 700;
const FIRST_READY_MS = 1500;
// One fixed voice per character (voice IDs live in the backend VOICES config); effects below apply to every line.
const CRITTER_RATES = [1.2, 1.32, 1.26];
const hashName = (s = "") => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
export const VOICE_FX = {
  you: () => ({ rate: 1, robot: false }),
  bot: () => ({ rate: 1, robot: true }),
  tool: (l) => ({ rate: CRITTER_RATES[hashName(l.name) % 3], robot: false }),
};
const clips = new Map();
export const plain = (t = "") => t.replace(/\*/g, "");
const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const under1000 = (n) => {
  const h = Math.floor(n / 100), r = n % 100;
  const rest = r < 20 ? (r || h ? (r ? ONES[r] : "") : "zero") : `${TENS[Math.floor(r / 10)]}${r % 10 ? `-${ONES[r % 10]}` : ""}`;
  return [h ? `${ONES[h]} hundred` : "", rest].filter(Boolean).join(" ");
};
export const numWords = (n) => {
  if (n >= 1e6) return String(n);
  const th = Math.floor(n / 1000), r = n % 1000;
  return [th ? `${under1000(th)} thousand` : "", r || !th ? under1000(r) : ""].filter(Boolean).join(" ");
};
// Text actually sent to TTS: numbers as words (caption keeps digits), ∞ as "forever", no emoji/symbols, plain quotes, "&" as "and".
export const ttsText = (t = "") => plain(t).normalize("NFC")
  .replace(/∞/g, " forever ")
  .replace(/\d{1,3}(?:,\d{3})+|\d+/g, (m) => numWords(Number(m.replace(/,/g, ""))))
  .replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"')
  .replace(/\s*&\s*/g, " and ").replace(/(\p{L})\/(\p{L})/gu, "$1 $2")
  .replace(/[^\p{L}\p{N}\s.,!?;:'"()\-—…%$€£#+]/gu, " ")
  .replace(/\s+/g, " ").trim();
const key = (l) => `${l.who}|${ttsText(l.text)}`;
let token = 0;
const active = new Set();

// Karaoke timing for the line currently voiced with word-by-word captions.
let prog = { text: "", t0: 0, dur: 0 };
export const voiceProgress = () => prog;

// Per-line audit log (in memory only) for checking sync and cut-offs.
const log = [];
if (typeof window !== "undefined") window.__dbaiVoiceLog = log;
const note = (e) => { log.push(e); if (log.length > 300) log.shift(); return e; };

// Fully decodes once at load so a broken or empty clip is caught before its line is due.
let offline = null;
const decodeOk = (buf) => {
  const O = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!O) return Promise.resolve(true);
  offline = offline || new O(1, 1, 22050);
  return new Promise((res) => { try { const p = offline.decodeAudioData(buf.slice(0), (b) => res(b.duration > 0.1), () => res(false)); p?.catch?.(() => res(false)); } catch { res(false); } });
};
const fetchClip = (id) => (id ? fetch(`${API}/voice/${id}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => (b ? decodeOk(b).then((ok) => (ok ? b : null)) : null)) : Promise.resolve(null));
const squash = (s = "") => s.replace(/\s+/g, " ").trim();
// The clip is only used if the server confirms it was generated from this exact text by this speaker's voice.
const matches = (m, who, text) => !!m && m.who === who && squash(m.text) === squash(text);

let pending = [];
soundStore.subscribe(() => {
  if (!soundStore.get()) stopVoice();
  else if (pending.length) { const p = pending; pending = []; prepareVoices(p); }
});

// Resolves once these lines' clips are fetched and decoded (or failed), capped at ms.
export const clipsReady = (lines, ms) => Promise.race([Promise.all(lines.map((l) => clips.get(key(l)) || null)), wait(ms)]);
export const prepareVoices = (lines) => {
  if (!soundStore.get()) { pending = [...pending, ...lines].slice(-60); return; }
  const need = lines.filter((l) => l?.text && ttsText(l.text) && !clips.has(key(l)));
  const uniq = [...new Map(need.map((l) => [key(l), l])).values()];
  for (let s = 0; s < uniq.length; s += 16) {
    const part = uniq.slice(s, s + 16);
    const req = axios.post(`${API}/voice/batch`, { lines: part.map(({ who, text }) => ({ who, text: ttsText(text) })) }).then((r) => r.data).catch(() => ({}));
    part.forEach((l, i) => {
      const k = key(l);
      const p = req.then(({ clips: c = [], meta = [] }) => {
        if (!c[i]) return null;
        if (!matches(meta[i], l.who, ttsText(l.text))) { note({ speaker: l.who, caption: plain(l.text), issue: "clip text mismatch, discarded" }); return null; }
        return fetchClip(c[i]);
      }).catch(() => null);
      clips.set(k, p);
      p.then((b) => { if (!b && clips.get(k) === p) clips.delete(k); });
    });
  }
};

const idle = () => { if (!active.size) { setDuck(1); desk.setMouth(0); music.duck(false); } };
const drop = (t) => {
  if (t.dead) return;
  t.dead = true;
  t.settle?.("dropped");
  const { el } = t.v;
  el.onended = null; el.onerror = null; el.oncanplaythrough = null;
  try { el.pause(); } catch { /* noop */ }
  t.nodes.forEach((n) => { try { n.disconnect(); } catch { /* noop */ } try { n.stop?.(); } catch { /* noop */ } });
  if (t.url) URL.revokeObjectURL(t.url);
  releaseVoiceEl(t.v);
};
const release = (t) => {
  active.delete(t);
  drop(t);
  if (prog.t === t) prog = { text: "", t0: 0, dur: 0 };
  idle();
};

// Lines loaded into their own audio element ahead of time (next 2 lines), so they're ready when their caption is due.
const preloaded = new Map();
const newTake = (line) => {
  let v = takeVoiceEl();
  if (!v && preloaded.size) { const [k0, t0] = preloaded.entries().next().value; preloaded.delete(k0); drop(t0); v = takeVoiceEl(); }
  if (!v) return null;
  const t = { v, url: null, nodes: [], dead: false, k: key(line) };
  t.ready = Promise.resolve(clips.get(key(line))).then((buf) => (buf && !t.dead ? load(t, buf) : false)).catch(() => false);
  return t;
};
export const preloadVoices = (lines = []) => {
  if (!soundStore.get() || !unlockStore.get()) { prepareVoices(lines); return; }
  lines.forEach((l) => {
    if (!l?.text || !ttsText(l.text)) return;
    const k = key(l);
    if (preloaded.has(k)) return;
    if (!clips.has(k)) prepareVoices([l]);
    const t = newTake(l);
    if (t) preloaded.set(k, t);
  });
};

export const stopVoice = () => {
  token++;
  [...active].forEach((t) => { if (t.entry && t.entry.endedAt == null) t.entry.stoppedAt = Math.round(performance.now() - t.entry.startAt); release(t); });
  prog = { text: "", t0: 0, dur: 0 };
  idle();
};

const wait = (ms) => new Promise((r) => setTimeout(() => r("timer"), ms));
export const speedFactor = () => BASE_RATE * (fastStore.get() ? 2 : 1);

const load = (t, buf) => new Promise((res) => {
  const { el } = t.v;
  t.url = URL.createObjectURL(new Blob([buf], { type: "audio/mpeg" }));
  el.oncanplaythrough = () => { el.oncanplaythrough = null; res(true); };
  el.onerror = () => res(false);
  el.src = t.url; el.load();
});

const wire = (t, ctx, robot) => {
  const out = ctx.createGain(); out.gain.value = 0.95;
  const an = ctx.createAnalyser(); an.fftSize = 512;
  t.nodes = [t.v.src, out, an];
  if (robot) {
    const dry = ctx.createGain(); dry.gain.value = 0.8;
    const wet = ctx.createGain(); wet.gain.value = 0;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 55;
    const depth = ctx.createGain(); depth.gain.value = 0.35;
    lfo.connect(depth).connect(wet.gain); lfo.start();
    t.v.src.connect(dry).connect(out); t.v.src.connect(wet).connect(out);
    t.nodes.push(dry, wet, lfo, depth);
  } else t.v.src.connect(out);
  out.connect(an).connect(ctx.destination);
  return an;
};

/**
 * Speaks one line. Calls onShow(karaoke) exactly once, at the moment the caption should appear:
 * with karaoke=true when audio starts within 700ms, otherwise karaoke=false (full caption).
 * Resolves { played } once the audio has ended (or, for cut lines, 250ms before its end).
 */
export const speak = async (line, { cutEarly = false, lateMs = 0, readyMs = READY_MS } = {}, onShow = () => {}) => {
  const { rate, robot } = (VOICE_FX[line?.who] || VOICE_FX.bot)(line || {});
  const my = token;
  const text = ttsText(line?.text || "");
  const entry = note({ speaker: line?.name || line?.who, who: line?.who, caption: plain(line?.text || ""), tts: text, voice: line?.who === "bot" ? "robot (filtered)" : line?.who === "tool" ? "critter (pitched)" : "worker (natural)", startAt: performance.now(), renders: 0, karaoke: false, played: false, dur: null, endedAt: null, stoppedAt: null, issue: "" });
  const show = (k) => { if (entry.renders || my !== token) return; entry.renders++; entry.karaoke = k; onShow(k); };
  // Never start while audio is still locked: wait for the running AudioContext, then 150ms.
  if (soundStore.get() && !unlockStore.get() && text) await Promise.race([audioReady(), wait(FIRST_READY_MS)]);
  if (unlockStore.get() && sinceUnlock() < 150) await wait(150 - sinceUnlock());
  if (my !== token) return { played: false };
  if (!soundStore.get() || !unlockStore.get() || !text) { entry.issue = !soundStore.get() ? "muted" : !unlockStore.get() ? "locked" : "no text"; show(false); return { played: false }; }
  if (!clips.has(key(line))) prepareVoices([line]);
  const ctx = getCtx();
  let t = preloaded.get(key(line));
  entry.preloaded = !!t;
  if (t) preloaded.delete(key(line)); else t = ctx && newTake(line);
  if (!ctx || !t) { entry.issue = "no audio element"; show(false); return { played: false }; }
  t.entry = entry;
  active.add(t);
  const { v } = t, ready = t.ready;
  // The first lines after the lamp tap get extra time to arrive instead of starting silently.
  const first = line.first || sinceUnlock() < 5000;
  let ok = await Promise.race([ready, wait(first ? FIRST_READY_MS : readyMs)]);
  const karaoke = ok === true;
  if (ok === "timer") { show(false); ok = await Promise.race([ready, wait(Math.max(0, (first ? Math.max(lateMs, 5000) : lateMs) - (first ? FIRST_READY_MS : readyMs)))]); }
  if (ok !== true || my !== token || t.dead) { entry.issue = ok === "timer" ? "audio too slow, captions only" : my !== token ? "cancelled" : "audio failed"; release(t); show(false); return { played: false }; }
  if (t.k !== key(line)) { entry.issue = "audio belongs to another line, captions only"; release(t); show(false); return { played: false }; }
  const { el } = v;
  const pitchy = line.who === "tool";
  el.preservesPitch = !pitchy; el.mozPreservesPitch = !pitchy; el.webkitPreservesPitch = !pitchy;
  const r = rate * speedFactor();
  el.playbackRate = r; el.defaultPlaybackRate = r;
  const an = wire(t, ctx, robot);
  const ended = new Promise((res) => { t.settle = res; el.onended = () => { entry.endedAt = Math.round(performance.now() - entry.startAt); res("ended"); }; el.onerror = () => res("error"); });
  // Safety net only fires once playback has stopped advancing, so slow playback is never cut before its last word.
  const stalled = () => new Promise((res) => {
    let last = -1, still = 0;
    const iv = setInterval(() => {
      if (t.dead) { clearInterval(iv); res("dropped"); return; }
      const c = el.currentTime;
      still = c > last ? 0 : still + 1; last = c;
      if (still >= 10) { clearInterval(iv); res("timer"); }
    }, 250);
    ended.then(() => clearInterval(iv));
  });
  setDuck(0.4); music.duck(true);
  try { await el.play(); } catch { entry.issue = "play() blocked"; release(t); show(false); return { played: false }; }
  if (my !== token) { release(t); return { played: false }; }
  const dur = el.duration / r;
  entry.played = true; entry.dur = Number.isFinite(dur) ? +dur.toFixed(2) : null;
  if (karaoke) prog = { text: plain(line.text), t0: performance.now(), dur, t };
  show(karaoke);
  const data = new Uint8Array(an.fftSize);
  const loop = () => {
    if (!active.has(t)) return;
    an.getByteTimeDomainData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i++) { const x = (data[i] - 128) / 128; sum += x * x; }
    desk.setMouth(Math.min(1, Math.sqrt(sum / data.length) * 4));
    requestAnimationFrame(loop);
  };
  loop();
  if (cutEarly && Number.isFinite(dur)) {
    ended.then(() => release(t));
    await Promise.race([ended, wait(Math.max(0, dur * 1000 - 250))]);
    return { played: true };
  }
  const how = await Promise.race([ended, stalled()]);
  if (how !== "ended" && how !== "dropped" && !entry.issue && entry.stoppedAt == null) entry.issue = how === "error" ? "audio error mid-play" : "playback stalled";
  release(t);
  return { played: true };
};
