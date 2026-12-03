import { useSyncExternalStore } from "react";
import { desk } from "./desk3d";
import { fastStore, sfx, unlockStore } from "./sound";
import { plain, preloadVoices, prepareVoices, speak, stopVoice } from "./voice";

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
let speaking = Promise.resolve();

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
export const silentMs = (t) => (600 + plain(t).length * 60) / (fastStore.get() ? 2 : 1);

// Waits ms, or less if the user taps to skip.
const hold = (ms) => new Promise((r) => { const tm = setTimeout(() => { skipNow = null; r(); }, ms); skipNow = () => { clearTimeout(tm); skipNow = null; r(); }; });

export const fireGag = (l) => {
  if (l.gag) String(l.gag).split(" ").forEach((g) => desk.gag(g, l));
  if (l.sfx) sfx[l.sfx]?.();
  if (l.punch) desk.gag("punch", l);
};

// Caption appears once, when its audio starts (or at 700ms with the full text); the line always plays to its end.
async function playLine(l, my, next, upcoming = []) {
  const t0 = performance.now();
  const cut = /—$/.test(plain(l.text).trim()) && !!next;
  const skipped = new Promise((r) => { skipNow = () => { skipNow = null; r("skip"); }; });
  const sp = speak(l, { cutEarly: cut, lateMs: silentMs(l.text), readyMs: kind === "idle" || kind === "react" ? 1500 : undefined }, (karaoke) => {
    if (my !== gen) return;
    setLine({ ...l, karaoke, at: performance.now() });
    desk.talk(l.who, l.name);
    fireGag(l);
  });
  speaking = sp.then(() => {}, () => {});
  preloadVoices(upcoming);
  const r = await Promise.race([sp, skipped]);
  skipNow = null;
  if (r === "skip") { stopVoice(); desk.talk(null); return my === gen; }
  if (my !== gen) return false;
  if (!r.played) await hold(Math.max(150, silentMs(l.text) - (performance.now() - t0) + (cut ? -250 : 0)));
  else if (!cut) await hold(gap());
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
  const after = pool.idleAfter ?? IDLE_AFTER;
  const wait = pool.gap ? pool.gap[0] : after - (Date.now() - lastAct);
  idleT = setTimeout(() => {
    if (!pool.gap && Date.now() - lastAct < after) return scheduleIdle();
    const ex = pickFrom(pool.idle);
    if (ex) { idleCount++; run(toLines(ex), "idle"); }
  }, Math.max(200, wait));
};

// Plays lines one at a time; resolves true if finished, false if interrupted.
async function run(lines, k = "say") {
  const my = ++gen;
  kind = k;
  clearTimeout(idleT);
  queue = lines;
  await Promise.race([speaking, new Promise((r) => setTimeout(r, 15000))]);
  if (my !== gen) return false;
  while (queue.length) {
    if (!(await playLine(queue[0], my, queue[1], queue.slice(1, 3)))) return false;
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
    if (p.intro?.length) prepareVoices(toLines(p.intro));
    prepareVoices(allLines(pool));
    if (p.intro?.length) return run(toLines(p.intro));
    gen++; queue = []; clearTimeout(idleT); desk.talk(null);
    scheduleIdle();
    return Promise.resolve(true);
  },
  say(lines) { return run(toLines(lines)); },
  react(key, { ifQuiet = false } = {}) {
    if (ifQuiet && queue.length && kind !== "idle") return Promise.resolve(false);
    const ex = pickFrom(pool.reactions?.[key]);
    return ex ? run(toLines(ex), "react") : Promise.resolve(false);
  },
  // Lets the current line and any opening (first) lines finish, drops the rest, then calls fn.
  finishCurrent(fn) { if (queue.length) { queue = [queue[0], ...queue.slice(1).filter((l) => l.first)]; pool.next = fn; } else fn(); },
  after(fn) { if (queue.length) pool.next = fn; else fn(); },
  busy: () => queue.length > 0,
  idleFor: () => Date.now() - lastAct,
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

export const useLine = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => line);
