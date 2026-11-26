import { useSyncExternalStore } from "react";
import { desk } from "./desk3d";
import { playVoice, prepareVoices, stopVoice } from "./voice";

const RATES = [1.2, 1.32, 1.26];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const subs = new Set();
const used = new Set();
let line = null;
let gen = 0;
let queue = [];
let pool = {};
let idleT = null;
let lastAct = 0;
let kind = "";

const emit = () => subs.forEach((f) => f());
const setLine = (l) => { line = l; emit(); };
const idOf = (ex) => ex.map((l) => l.text).join("|");

const mk = ([who, text, extra], p = pool) => ({
  who, text, ...(extra || {}),
  name: who === "you" ? "You" : who === "bot" ? (p.botName || "The AI") : (extra?.name || p.toolName || "Critter"),
});
const toLines = (ex, p) => ex.map((l) => (Array.isArray(l) ? mk(l, p) : { ...mk([l.who, l.text, l], p), ...l }));
const optsFor = (l) => (l.who === "bot" ? { robot: true } : l.who === "tool" ? { rate: RATES[(l.idx || 0) % 3] } : {});
const silentMs = (t) => Math.max(1800, 900 + t.length * 55);

async function playLine(l, my) {
  setLine(l);
  desk.talk(l.who, l.name);
  const d = await playVoice(l, optsFor(l));
  if (my !== gen) return false;
  await wait(d ? d * 1000 + 400 : silentMs(l.text));
  if (my !== gen) return false;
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
  if (!pool.idle) return;
  const [a, b] = pool.gap || [5000, 8000];
  const delay = a + Math.random() * (b - a);
  idleT = setTimeout(() => {
    if (Date.now() - lastAct < Math.min(delay, 4000)) return scheduleIdle();
    const ex = pickFrom(pool.idle);
    if (ex) run(toLines(ex), "idle");
  }, delay);
};

// Plays lines one at a time; resolves true if finished, false if interrupted.
async function run(lines, k = "say") {
  const my = ++gen;
  kind = k;
  clearTimeout(idleT);
  stopVoice();
  queue = lines;
  while (queue.length) {
    if (!(await playLine(queue[0], my))) return false;
    queue = queue.slice(1);
  }
  if (my !== gen) return false;
  if (pool.next) { const n = pool.next; pool.next = null; n(); } else scheduleIdle();
  return true;
}

const allLines = (p) => [...(p.intro || []), ...(p.idle || []).flat(), ...Object.values(p.reactions || {}).flat(2)]
  .filter((l) => Array.isArray(l) && typeof l[1] === "string").map((l) => mk(l, p));

export const dialogue = {
  // Starts a screen: plays its intro (if any), then idle banter from its pool.
  screen(name, p = {}) {
    pool = { name, ...p };
    prepareVoices(allLines(pool));
    if (p.intro?.length) return run(toLines(p.intro));
    gen++; clearTimeout(idleT); stopVoice(); desk.talk(null);
    scheduleIdle();
    return Promise.resolve(true);
  },
  // Interrupts banter with specific lines.
  say(lines) { return run(toLines(lines)); },
  // Picks an unused exchange from a reaction pool.
  react(key, { ifQuiet = false } = {}) {
    if (ifQuiet && queue.length && kind !== "idle") return Promise.resolve(false);
    const ex = pickFrom(pool.reactions?.[key]);
    return ex ? run(toLines(ex)) : Promise.resolve(false);
  },
  // Runs fn after the current lines finish (or now if quiet).
  after(fn) { if (queue.length) pool.next = fn; else fn(); },
  busy: () => queue.length > 0,
  prepare(lines) { prepareVoices(toLines(lines)); },
  stop() { gen++; queue = []; clearTimeout(idleT); stopVoice(); desk.talk(null); pool = {}; setLine(null); },
};

const markActive = () => { lastAct = Date.now(); };
["pointerdown", "keydown", "touchstart"].forEach((e) => window.addEventListener(e, markActive, { capture: true, passive: true }));
window.addEventListener("voice:replay", () => { if (queue.length) run(queue, kind); });

export const useLine = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => line);
