// Pre-generates every fixed (non-personalised) voice line into public/voice + manifest.json.
// Usage: node scripts/bake-voices.mjs <api-base e.g. http://localhost:8001/api> <backend voice_cache dir>
// Re-run whenever fixed lines in src/lib/lines.js (or the backend VOICES config) change.
import { copyFileSync, mkdtempSync, readdirSync, readFileSync, writeFileSync, existsSync, unlinkSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const [api, cacheDir] = process.argv.slice(2);
if (!api || !cacheDir) { console.error("usage: bake-voices.mjs <api-base> <voice_cache dir>"); process.exit(1); }
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "src");
const out = join(root, "public", "voice");
const tmp = mkdtempSync(join(tmpdir(), "bake-"));
const load = async (rel) => { const f = join(tmp, rel.replace(/\W/g, "_") + ".mjs"); writeFileSync(f, readFileSync(join(src, rel), "utf8")); return import(f); };
const L = await load("lib/lines.js");
const { ttsText } = await load("lib/tts.js");

const WHO = new Set(["you", "bot", "tool"]);
const lines = [];
const add = (who, text) => { if (WHO.has(who) && typeof text === "string" && !/[{}$]/.test(text) && ttsText(text)) lines.push({ who, text }); };
const walk = (v) => {
  if (Array.isArray(v)) { if (v.length >= 2 && WHO.has(v[0]) && typeof v[1] === "string") add(v[0], v[1]); else v.forEach(walk); }
  else if (v && typeof v === "object") { if (WHO.has(v.who) && typeof v.text === "string") add(v.who, v.text); else Object.values(v).forEach(walk); }
};
Object.values(L).forEach(walk);
// Plain string lists in lines.js: who speaks them.
const STRINGS = { PROP_JOKES: "bot", REACT_YOU: "you", EQUIP_YOU: "you", UNEMP_LEVEL_YOU: "you" };
for (const [name, who] of Object.entries(STRINGS)) {
  const v = L[name];
  (Array.isArray(v) ? v : Object.values(v || {}).flat()).forEach((t) => add(who, t));
}
// Literal ai("…") / you("…") / ["bot", "…"] lines in components.
const files = readdirSync(join(src, "components", "game")).map((f) => join(src, "components", "game", f));
for (const f of files) {
  const s = readFileSync(f, "utf8");
  for (const m of s.matchAll(/\b(ai|you)\("([^"$`]+)"/g)) add(m[1] === "ai" ? "bot" : "you", m[2]);
  for (const m of s.matchAll(/\["(you|bot|tool)",\s*"([^"$`]+)"/g)) add(m[1], m[2]);
}

const uniq = [...new Map(lines.map((l) => [`${l.who}|${ttsText(l.text)}`, l])).values()];
console.log(`fixed lines: ${uniq.length}`);
const manifest = {};
for (let i = 0; i < uniq.length; i += 8) {
  const part = uniq.slice(i, i + 8);
  const r = await fetch(`${api}/voice/batch`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lines: part.map((l) => ({ who: l.who, text: ttsText(l.text) })) }) });
  const { clips = [], meta = [] } = await r.json();
  part.forEach((l, j) => {
    const k = clips[j];
    if (!k || !existsSync(join(cacheDir, `${k}.mp3`))) { console.warn("FAILED", l.who, l.text); return; }
    copyFileSync(join(cacheDir, `${k}.mp3`), join(out, `${k}.mp3`));
    manifest[`${l.who}|${ttsText(l.text)}`] = { f: k, who: l.who, voice: meta[j]?.voice };
  });
  process.stdout.write(`.${Math.min(i + 8, uniq.length)}`);
}
const keep = new Set(Object.values(manifest).map((e) => `${e.f}.mp3`));
readdirSync(out).forEach((f) => { if (f.endsWith(".mp3") && !keep.has(f)) unlinkSync(join(out, f)); });
writeFileSync(join(out, "manifest.json"), JSON.stringify(manifest));
console.log(`\nbaked ${Object.keys(manifest).length} clips`);
