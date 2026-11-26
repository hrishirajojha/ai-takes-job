import { useSyncExternalStore } from "react";
import { desk } from "./desk3d";
import { fastStore, sfx, unlockStore } from "./sound";
import { plain, playVoice, prepareVoices, stopVoice } from "./voice";

const RATES = [1.2, 1.32, 1.26];
const IDLE_AFTER = 12000, IDLE_MAX = 2;
const subs = new Set();
const used = new Set();
let line = null;
let gen = 0;
let queue = [];
let pool = {};
let idleT = null;
let idleCount = 0;
let lastAct = Date.now();
let kind = "";
let skipNow = null;

const emit = () => subs.forEach((f) => f());
const setLine = (l) => { line = l; emit(); };
const idOf = (ex) => ex.map((l) => (Array.isArray(l) ? l[1] : l.text)).join("|");
const gap = () => (fastStore.get() ? 60 : 120);

const mk = ([who, text, extra], p = pool) => ({
  who, text, ...(extra || {}),
  name: who === "you" ? "You" : who === "bot" ? (p.botName || "The AI") : (extra?.name || p.toolName || "Critter"),
});
const toLines = (ex, p) => ex.map((l, i) => {
  const o = Array.isArray(l) ? mk(l, p) : { ...mk([l.who, l.text, l], p), ...l };
  return ex.length > 1 && i === ex.length - 1 && o.punch !== false ? { ...o, punch: true } : o;
});
export const voiceOpts = (l) => (l.who === "bot" ? { robot: true } : l.who === "tool" ? { rate: RATES[(l.idx || 0) % 3] } : {});
export const silentMs = (t) => (600 + plain(t).length * 60) / (fastStore.get() ? 2 : 1);

// Waits ms, or less if the user taps to skip.
const hold = (ms) => new Promise((r) => { const tm = setTimeout(() => { skipNow = null; r(); }, ms); skipNow = () => { clearTimeout(tm); skipNow = null; r(); }; });

export const fireGag = (l) => {
  if (l.gag) String(l.gag).split(" ").forEach((g) => desk.gag(g, l));
  if (l.sfx) sfx[l.sfx]?.();
  if (l.punch) desk.gag("punch", l);
};

async function playLine(l, my, next) {
  setLine({ ...l, at: performance.now() });
  desk.talk(l.who, l.name);
  fireGag(l);
  const skipped = new Promise((r) => { skipNow = () => { skipNow = null; r(-1); }; });
  const d = await Promise.race([playVoice(l, voiceOpts(l)), skipped]);
  if (my !== gen) return false;
  if (d === -1) { stopVoice(); desk.talk(null); return true; }
  const cut = /—$/.test(plain(l.text).trim()) && next;
  const ms = d ? d * 1000 + (cut ? -250 : gap()) : silentMs(l.text) + (cut ? -250 : 0);
  await hold(Math.max(150, ms));
  if (my !== gen) return false;
  if (cut) stopVoice();
  desk.talk(null);
  return true;
}

const pickFrom = (list = []) => {
  const fresh = list.filter((ex) => !used.has(idOf(ex)));
  if (!fresh.length) return null;
  const ex = fresh[Math.floor(Math.random() * fresh.length)];
  used.add(idOf(ex));
  return ex;
};

const scheduleIdle = () => {
  clearTimeout(idleT);
  if (!pool.idle || idleCount >= (pool.idleMax ?? IDLE_MAX)) return;
  const wait = pool.gap ? pool.gap[0] : IDLE_AFTER - (Date.now() - lastAct);
  idleT = setTimeout(() => {
    if (!pool.gap && Date.now() - lastAct < IDLE_AFTER) return scheduleIdle();
    const ex = pickFrom(pool.idle);
    if (ex) { idleCount++; run(toLines(ex), "idle"); }
  }, Math.max(200, wait));
};

// Plays lines one at a time; resolves true if finished, false if interrupted.
async function run(lines, k = "say") {
  const my = ++gen;
  kind = k;
  clearTimeout(idleT);
  stopVoice();
  queue = lines;
  while (queue.length) {
    if (!(await playLine(queue[0], my, queue[1]))) return false;
    queue = queue.slice(1);
  }
  if (my !== gen) return false;
  kind = "";
  lastAct = Math.max(lastAct, Date.now());
  if (pool.next) { const n = pool.next; pool.next = null; n(); } else scheduleIdle();
  return true;
}

const allLines = (p) => [...(p.intro || []), ...(p.idle || []).flat(), ...Object.values(p.reactions || {}).flat(2)]
  .filter((l) => Array.isArray(l) && typeof l[1] === "string").map((l) => mk(l, p));

export const dialogue = {
  // Starts a screen: plays its intro (if any), then occasional idle banter.
  screen(name, p = {}) {
    pool = { name, ...p };
    idleCount = 0;
    prepareVoices(allLines(pool));
    if (p.intro?.length) return run(toLines(p.intro));
    gen++; queue = []; clearTimeout(idleT); stopVoice(); desk.talk(null);
    scheduleIdle();
    return Promise.resolve(true);
  },
  say(lines) { return run(toLines(lines)); },
  react(key, { ifQuiet = false } = {}) {
    if (ifQuiet && queue.length && kind !== "idle") return Promise.resolve(false);
    const ex = pickFrom(pool.reactions?.[key]);
    return ex ? run(toLines(ex)) : Promise.resolve(false);
  },
  after(fn) { if (queue.length) pool.next = fn; else fn(); },
  busy: () => queue.length > 0,
  skip() { if (skipNow) { stopVoice(); skipNow(); } },
  prepare(lines) { prepareVoices(toLines(lines)); },
  // Only the screen that owns the dialogue may stop it.
  stop(name) {
    if (name && pool.name && pool.name !== name) return;
    gen++; queue = []; clearTimeout(idleT); stopVoice(); desk.talk(null); pool = {}; setLine(null);
  },
};

const markActive = () => { lastAct = Date.now(); };
["pointerdown", "keydown", "touchstart"].forEach((e) => window.addEventListener(e, markActive, { capture: true, passive: true }));
const INTERACTIVE = "button, a, input, textarea, select, label, [role='button'], [role='dialog']";
window.addEventListener("pointerdown", (e) => { if (unlockStore.get() && !e.target.closest?.(INTERACTIVE)) dialogue.skip(); });
window.addEventListener("voice:replay", () => { if (queue.length) run(queue, kind || "say"); });

export const useLine = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => line);
