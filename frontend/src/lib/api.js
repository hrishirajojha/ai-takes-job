import axios from "axios";

export const BACKEND = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND}/api`;

export const analyze = async ({ file, text, jobTitle, teamCode }) => {
  const fd = new FormData();
  if (jobTitle) fd.append("job_title", jobTitle);
  if (file) fd.append("file", file);
  if (text) fd.append("text", text);
  if (teamCode) fd.append("team_code", teamCode);
  const { data } = await axios.post(`${API}/analyze`, fd, { timeout: 180000 });
  return data;
};

export const boostScore = async (id, days) => (await axios.post(`${API}/scores/${id}/boost`, { days })).data;
export const getLeaderboard = async () => (await axios.get(`${API}/leaderboard`)).data.scores;
export const createTeam = async (name) => (await axios.post(`${API}/teams`, { name })).data;
export const getTeam = async (code) => (await axios.get(`${API}/teams/${code}`)).data;
export const joinTeam = async (code, scoreId) => (await axios.post(`${API}/teams/${code}/join`, { score_id: scoreId })).data;

export const shareUrl = (teamCode) => (teamCode ? `${BACKEND}/api/share/team/${teamCode}` : `${BACKEND}/api/share`);
export const appHost = () => window.location.host.toUpperCase();

export const ordinal = (i) => {
  const n = i + 1, t = n % 100;
  return `${n}${t >= 11 && t <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"}`;
};
const ACRO = new Set(["AI", "UGC", "HR", "UX", "UI", "IT", "QA", "VP", "PR", "PM", "ML", "SEO", "CEO", "CFO", "CTO", "COO", "CMO", "CIO", "SDR", "BDR", "II", "III", "IV", "R&D", "B2B", "SAAS", "GTM", "CRM", "ERP", "FP&A", "DEVOPS"]);
const SMALL_W = new Set(["of", "and", "the", "for", "at", "in", "to", "a", "an", "on", "or"]);
const word = (w, i) => {
  const u = w.toUpperCase();
  if (u === "SAAS") return "SaaS";
  if (ACRO.has(u)) return u;
  if (/\p{Ll}/u.test(w) && /\p{Lu}/u.test(w.slice(1))) return w;
  if (i > 0 && SMALL_W.has(w.toLowerCase())) return w.toLowerCase();
  return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
};
// Title Case for job titles; acronyms stay in caps and mixed-case words (iOS, McKinsey) are kept.
export const tc = (s = "") => { let i = 0; return String(s).replace(/\p{L}[\p{L}&0-9]*/gu, (w) => word(w, i++)); };
export const spokenJob = (s = "") => tc(s);

export const SAMPLE_SCORES = [
  { job_title: "PLUMBER", days: 9999, sample: true },
  { job_title: "NURSE", days: 8760, sample: true },
  { job_title: "TEACHER", days: 5110, sample: true },
  { job_title: "CHEF", days: 4380, sample: true },
  { job_title: "DEVELOPER", days: 1460, sample: true },
];

export const padScores = (scores, n = 5) => {
  const list = [...scores];
  SAMPLE_SCORES.forEach((s) => { if (list.length < n) list.push(s); });
  return list.sort((a, b) => b.days - a.days).slice(0, n);
};

export const buildRows = (scores, me, limit = 5) => {
  const list = scores.filter((s) => !me || s.id !== me.score_id).map((s) => ({ ...s, me: false }));
  if (me) list.push({ id: me.score_id, job_title: me.job_title, days: me.days, me: true });
  list.sort((a, b) => b.days - a.days);
  const shown = list.slice(0, limit).map((r, i) => ({ ...r, rank: i }));
  if (me && !shown.some((r) => r.me)) shown.push({ job_title: me.job_title, days: me.days, me: true, sep: true, rank: Math.max(limit, (me.rank || limit + 1) - 1) });
  return shown;
};

export const EMERGENT_URL = "https://app.emergent.sh/?utm_source=viral_build&utm_medium=organic_viral_build";
export const EMERGENT_LOGO = "https://customer-assets-eiarnc6j.emergentagent.net/job_ai-takes-job--5zm8tzlw/artifacts/bf9dd73e3aba7fbc_image.png";
const MINE = "dbai-mine";
export const myScoreIds = () => { try { return JSON.parse(localStorage.getItem(MINE) || "[]"); } catch { return []; } };
export const rememberScore = (id) => { try { localStorage.setItem(MINE, JSON.stringify([id, ...myScoreIds()].slice(0, 50))); } catch { /* private mode */ } };
export const isMine = (r) => !!r?.id && myScoreIds().includes(r.id);
export const errorCode = (e) => e?.response?.data?.detail?.code || (e?.code === "ECONNABORTED" ? "NET_TIMEOUT" : e?.response ? `HTTP_${e.response.status}` : "NETWORK");

export const ROW_COLORS = ["#FFEC27", "#FFA300", "#FF77A8", "#29ADFF", "#00E436", "#FFF1E8"];
