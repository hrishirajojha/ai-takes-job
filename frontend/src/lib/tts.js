// Pure text helpers shared with scripts/bake-voices.mjs (no imports here).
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
