import io
import html
import asyncio
import hashlib
import os
import re
import json
import uuid
import random
import time
import string
import unicodedata
import logging
from pathlib import Path
from datetime import datetime, timezone
from typing import Annotated, Optional, List

from dotenv import load_dotenv
from fastapi import FastAPI, APIRouter, UploadFile, File, Form, HTTPException, Request
from fastapi.responses import Response, HTMLResponse, FileResponse
from starlette.middleware.cors import CORSMiddleware
from starlette.middleware.gzip import GZipMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, BeforeValidator, ConfigDict
from bson import ObjectId
from pypdf import PdfReader
from PIL import Image, ImageDraw, ImageFont
from emergentintegrations.llm.chat import LlmChat, UserMessage, TextDelta, StreamDone
from tools_data import AI_TOOLS, candidate_tools
try:
    import litellm
    litellm.suppress_debug_info = True
except Exception:
    pass

ROOT_DIR = Path(__file__).parent
LOGO_DIR = ROOT_DIR / "static" / "logos"
for _t in AI_TOOLS:
    if not (LOGO_DIR / _t["logo_file"]).is_file():
        logging.warning("logo missing for %s (%s)", _t["name"], _t["logo_file"])
load_dotenv(ROOT_DIR / '.env')

client = AsyncIOMotorClient(os.environ['MONGO_URL'])
db = client[os.environ['DB_NAME']]
EMERGENT_LLM_KEY = os.environ['EMERGENT_LLM_KEY']
LLM_TIMEOUT = 25

app = FastAPI()
api = APIRouter(prefix="/api")
logger = logging.getLogger("daysbeforeai")
logging.basicConfig(level=logging.INFO)
for _n in ("LiteLLM", "litellm", "httpx", "openai"):
    logging.getLogger(_n).setLevel(logging.WARNING)
SCAN_LIMIT_MINUTE = int(os.environ["SCAN_LIMIT_MINUTE"])
SCAN_LIMIT_DAY = int(os.environ["SCAN_LIMIT_DAY"])
TRUSTED_PROXY_HOPS = int(os.environ["TRUSTED_PROXY_HOPS"])
_scan_usage = {}

PyObjectId = Annotated[str, BeforeValidator(lambda v: str(v) if isinstance(v, ObjectId) else v)]


class BaseDocument(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    id: Optional[PyObjectId] = Field(default=None, alias="_id")

    def to_mongo(self):
        d = self.model_dump(by_alias=True, exclude={"id"})
        return d

    @classmethod
    def from_mongo(cls, doc):
        return cls.model_validate(doc) if doc else None


class Score(BaseDocument):
    job_title: str
    days: int
    mode: str = "full"
    team_code: Optional[str] = None
    base_days: Optional[int] = None
    bonus_cap: Optional[int] = None
    created_at: str


class Boost(BaseModel):
    model_config = ConfigDict(extra="forbid")
    days: int


class Team(BaseDocument):
    code: str
    name: str
    created_at: str


class TeamCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: Optional[str] = ""


class JoinTeam(BaseModel):
    model_config = ConfigDict(extra="forbid")
    score_id: str


SYSTEM_PROMPT = """You are the AI BOSS in a deadpan 1980s arcade comedy game called "Days Before AI Takes Your Job".
You read a person's resume and respond with JSON ONLY. No prose, no markdown fences.

Return exactly this shape:
{
  "is_resume": true or false,
  "job_title": "their current or most recent title, short (max 28 chars)",
  "automation_score": 0-100 integer (how much of this job's day-to-day tasks current AI can realistically do today),
  "replacement_name": "a funny fake AI product named after their job, e.g. CampaignGPT Pro v7.2 (max 24 chars)",
  "resume_words": ["5 real words or short phrases copied from their resume, max 18 chars each, buzzwords preferred"],
  "boss_lines": ["3 roasts about the JOB: MAX 10 WORDS each. Short, punchy, deadpan, one joke per line, no explanations"],
  "tasks_eaten": ["3 tasks from their role AI already does, max 40 chars each"],
  "human_skills": ["2-3 things in their profile AI can't do well, MAX 3 WORDS each, e.g. 'Client wishes'"],
  "power_ups": [{"skill": "skill name, MAX 4 WORDS", "why": "why it helps, MAX 12 WORDS", "first_step": "ONE concrete action this week, MAX 9 WORDS", "days_bonus": integer 60-400 (how many extra days this skill would REALLY buy this role; vary them, most protective skill highest)}, x3],
  "replacements": [{"tool_name": "EXACT name from CANDIDATE AI TOOLS", "task_it_eats": "short NOUN phrase, MAX 3 WORDS, no verbs, never starting with a verb or -ing word, e.g. campaign briefs, outreach DMs, short clips", "threat_score": 0-100 integer (how much of THIS role's work this tool can do), "line": "MAX 7 WORDS about the TASK. Short, punchy, deadpan, one joke, no explanations, never insulting the tool or the person", "intro": "the tool introducing itself as a little critter: cute, cheeky, one line, introduces itself by name, says what it does, max 8 words, e.g. 'Higgsfield! I make your b-roll. Action!'"}, up to 3]
}
REPLACEMENTS: pick up to 3 tools ONLY from the CANDIDATE AI TOOLS list in the message. Never invent a tool or change its name. If no candidates are given or none fit, return "replacements": [].

Style for every line: short, punchy, deadpan, one joke per line, no explanations. Tone: deadpan mid-career office humour (appraisals, reorgs, status updates, back-to-back meetings, "per my last email", quarterly decks).
Mock the JOB and corporate habits, never the PERSON.
Never comment on age, gender, ethnicity, religion, health, appearance, location, career gaps or salary.
Power-ups must be specific to their role and genuinely useful: name real tools/methods, and the first step must be doable this week.
Be honest with automation_score: routine desk/content/analysis roles score higher, hands-on, regulated, physical or deeply relational roles score lower.
If the text is not a resume or professional profile, return {"is_resume": false} with the other fields empty."""


QUICK_PROMPT = SYSTEM_PROMPT.split("Return exactly this shape:")[0].replace(
    "You read a person's resume", "You are given ONLY a job title someone typed (no resume)") + """Return exactly this shape:
{
  "is_real_job": true or false (false if it is not a real job title, is gibberish, a joke, or is offensive),
  "is_resume": true,
  "job_title": "cleaned, standard version of what they typed: fix typos, Title Case, max 30 chars",
  "automation_score": 0-100 integer (how much of this job's typical day-to-day tasks current AI can realistically do today),
  "replacement_name": "a funny fake AI product named after the job, e.g. CampaignGPT Pro v7.2 (max 24 chars)",
  "resume_words": ["5 buzzwords typical for this role, max 18 chars each"],
  "boss_lines": ["3 roasts about what this JOB typically does: MAX 10 WORDS each. Short, punchy, deadpan, one joke per line, no explanations"],
  "tasks_eaten": ["3 tasks this role typically does that AI already does, max 40 chars each"],
  "human_skills": ["2-3 things people in this role do that AI can't do well, MAX 3 WORDS each"],
  "power_ups": [{"skill": "skill name, MAX 4 WORDS", "why": "why it helps, MAX 12 WORDS", "first_step": "ONE concrete action this week, MAX 9 WORDS", "days_bonus": integer 60-400 (how many extra days this skill would REALLY buy this role; vary them, most protective skill highest)}, x3],
  "replacements": [{"tool_name": "EXACT name from CANDIDATE AI TOOLS", "task_it_eats": "short NOUN phrase, MAX 3 WORDS, no verbs, never starting with a verb or -ing word, e.g. campaign briefs, outreach DMs, short clips", "threat_score": 0-100 integer (how much of THIS role's work this tool can do), "line": "MAX 7 WORDS about the TASK. Short, punchy, deadpan, one joke, no explanations, never insulting the tool or the person", "intro": "the tool introducing itself as a little critter: cute, cheeky, one line, introduces itself by name, says what it does, max 8 words, e.g. 'Higgsfield! I make your b-roll. Action!'"}, up to 3]
}
REPLACEMENTS: pick up to 3 tools ONLY from the CANDIDATE AI TOOLS list in the message. Never invent a tool or change its name. If no candidates are given or none fit, return "replacements": [].

Style for every line: short, punchy, deadpan, one joke per line, no explanations. Tone: deadpan mid-career office humour (appraisals, reorgs, status updates, back-to-back meetings, "per my last email", quarterly decks).
Mock the JOB and corporate habits, never the PERSON. Never comment on age, gender, ethnicity, religion, health, appearance, location or salary.
Base everything on what this role typically does. Power-ups must be specific to the role and genuinely useful: name real tools/methods.
Be honest with automation_score: routine desk/content/analysis roles score higher, hands-on, regulated, physical or deeply relational roles score lower.
If is_real_job is false, return {"is_real_job": false} only."""


def now_iso():
    return datetime.now(timezone.utc).isoformat()


def compute_days(score: int) -> int:
    d = round(60 + ((100 - score) / 100) ** 1.6 * 3600)
    return max(30, min(9999, d))


def wclip(s, n):
    w = str(s).split()
    return " ".join(w[:n]).rstrip(",;:-") + ("." if len(w) > n and not re.search(r"[.!?]$", " ".join(w[:n])) else "")


def full_line(s) -> str:
    t = re.sub(r"\s+", " ", str(s or "")).strip()
    return t if not t or re.search(r"[.!?…—]$", t) else t + "."


SHORTEN_PROMPT = """Rewrite each numbered comedy line so it fits its word limit. Keep the joke and meaning.
Each rewrite must be ONE complete sentence that ends naturally. Never cut a sentence off.
Reply with JSON only: {"lines": ["rewrite 1", "rewrite 2", ...]} in the same order."""


async def shorten_spoken(result: dict):
    bl = result.get("boss_lines") or []
    short = [b for b in bl if len(str(b).split()) <= 10]
    if not bl or short:
        if short and short[0] != bl[0]:
            bl.remove(short[0]); bl.insert(0, short[0])
        return
    slots = [(bl, 0, 10)]
    long = [(o, k, n) for o, k, n in slots if len(str(o[k]).split()) > n]
    if not long:
        return
    msg = "\n".join(f"{i + 1}. (max {n} words) {o[k]}" for i, (o, k, n) in enumerate(long))
    try:
        got = (extract_json(await llm_once(SHORTEN_PROMPT, msg, 12)) or {}).get("lines") or []
    except Exception as e:
        logger.warning("SHORTEN %s", getattr(e, "code", type(e).__name__))
        return
    for (o, k, n), new in zip(long, got):
        new = full_line(new)
        if new and len(new.split()) <= n + 1:
            o[k] = new


def clip(s, n):
    s = str(s or "").strip()
    return s if len(s) <= n else s[: n - 1].rstrip() + "…"


def extract_json(text: str) -> dict:
    t = (text or "").strip()
    t = re.sub(r"```(?:json|JSON)?", "", t).strip()
    a, b = t.find("{"), t.rfind("}")
    if a == -1 or b == -1:
        raise ValueError("no json")
    return json.loads(t[a: b + 1])


DANGLING = {"a", "an", "and", "as", "at", "by", "for", "from", "in", "into", "of", "on", "or", "the", "to", "with", "your", "their", "its"}


def words(s, n):
    w = str(s or "").split()
    if len(w) <= n:
        return " ".join(w)
    # Cut at n words, then drop dangling connectors and possessives so no phrase ends mid-thought.
    w = w[:n]
    while len(w) > 1 and (w[-1].lower().strip(",;:-") in DANGLING or re.search(r"['’]s$", w[-1])):
        w.pop()
    return " ".join(w).rstrip(",;:-")


FALLBACK_LINES = ["Your status update is now my status update.", "I attended your 9am, 10am and 11am. Simultaneously.",
                  "Per my last email, I am the email."]
FALLBACK_TASKS = ["Status updates", "Meeting notes", "The quarterly deck nobody opens"]
FALLBACK_PUPS = [{"skill": "AI PROMPTING FOR YOUR ROLE", "why": "Delegate the boring half of your job to the robot.",
                  "first_step": "Redo one recurring weekly task with an AI assistant.", "days_bonus": 180},
                 {"skill": "READING THE ROOM", "why": "AI can't sense when a meeting has gone wrong.",
                  "first_step": "Ask one stakeholder what actually worries them this quarter.", "days_bonus": 120},
                 {"skill": "BUILDING SMALL TOOLS", "why": "People who build with AI get promoted, not replaced.",
                  "first_step": "Automate one spreadsheet chore you repeat every week.", "days_bonus": 240}]


def bonus(v):
    try:
        return max(60, min(400, int(float(v))))
    except (TypeError, ValueError):
        return 150


VERBISH = {"cut", "make", "write", "edit", "generate", "create", "remove", "draft", "build", "design", "turn", "clean", "fix", "run", "handle", "answer", "manage", "translate", "summarise", "summarize", "automate", "analyse", "analyze", "track", "plan", "schedule", "find", "review", "code", "test", "debug", "grade", "send", "book", "resize", "reframe", "animate", "transcribe", "dub", "clip"}


def noun_task(text: str) -> str:
    w = re.sub(r"[^\w&'+\- ]", " ", str(text)).split()
    while len(w) > 1 and (w[0].lower().endswith("ing") or w[0].lower() in VERBISH):
        w = w[1:]
    w = [x for x in w if x.lower() not in {"the", "your", "all", "every"}] or w
    for i, x in enumerate(w):
        if i and x.lower() in {"from", "for", "in", "on", "with", "to", "into", "across", "by", "and"}:
            w = w[:i]
            break
    w = [x.lower() if re.fullmatch(r"[A-Z][a-z'\-]+", x) else x for x in w[:3]]
    return " ".join(w) if w else "busywork"


def sanitize_tools(raw_list, candidates, base_threat: int = 50) -> list:
    by_name = {c["name"].lower(): c for c in candidates}
    out, seen = [], set()
    raw_list = [r for r in (raw_list or []) if isinstance(r, dict)]
    # Fill up to 3 from the candidates if the AI picked fewer, so every job meets its replacements.
    for i, c in enumerate([c for c in candidates if c["name"].lower() not in {str(r.get("tool_name", "")).strip().lower() for r in raw_list}]):
        if len(raw_list) >= 3:
            break
        raw_list.append({"tool_name": c["name"], "task_it_eats": c["tasks"][0], "threat_score": max(5, base_threat - 8 * (i + 1))})
    for r in raw_list or []:
        if not isinstance(r, dict):
            continue
        c = by_name.get(str(r.get("tool_name", "")).strip().lower())
        if not c or c["name"] in seen:
            continue
        seen.add(c["name"])
        try:
            threat = max(0, min(100, int(float(r.get("threat_score", 50)))))
        except (TypeError, ValueError):
            threat = 50
        logo = c.get("logo_file") or ""
        out.append({"name": c["name"], "short_description": c["short_description"], "website": c["website"],
                    "brand_colour": c["brand_colour"],
                    "kind": c["kind"],
                    "logo_url": f"/api/logos/{logo}" if logo and (LOGO_DIR / logo).is_file() else "",
                    "task_it_eats": noun_task(r.get("task_it_eats") or c["tasks"][0]),
                    "threat_score": threat, "days": compute_days(threat), "line": full_line(r.get("line")),
                    "intro": full_line(r.get("intro"))})
        if len(out) == 3:
            break
    # Each critter gets its own number: a repeated score is nudged down until its days differ.
    used = set()
    for t in sorted(out, key=lambda t: -t["threat_score"]):
        while t["days"] in used and t["threat_score"] > 0:
            t["threat_score"] = max(0, t["threat_score"] - 8)
            t["days"] = compute_days(t["threat_score"])
        used.add(t["days"])
    return sorted(out, key=lambda t: t["days"])


def sanitize(raw: dict, fallback_title: str = "") -> dict:
    if raw.get("is_real_job") is False:
        return {"is_resume": True, "is_real_job": False}
    if not raw.get("is_resume"):
        return {"is_resume": False}
    try:
        score = max(0, min(100, int(float(raw.get("automation_score", 50)))))
    except (TypeError, ValueError):
        score = 50
    pups = []
    for p in (raw.get("power_ups") or [])[:3]:
        if isinstance(p, dict):
            pups.append({"skill": clip(words(p.get("skill"), 6), 40).upper(), "why": words(p.get("why"), 12),
                         "first_step": words(p.get("first_step"), 9), "days_bonus": bonus(p.get("days_bonus"))})
    pups += FALLBACK_PUPS[len(pups):3]
    rwords = [clip(w, 18).upper() for w in (raw.get("resume_words") or []) if str(w).strip()][:5]
    while len(rwords) < 5:
        rwords.append(["SYNERGY", "STAKEHOLDERS", "Q3 ROADMAP", "STATUS UPDATE", "PER MY LAST EMAIL"][len(rwords)])
    human = [words(h, 3) for h in (raw.get("human_skills") or []) if str(h).strip()][:3] or ["Reading the room"]
    lines = [full_line(b) for b in (raw.get("boss_lines") or []) if str(b).strip()][:3]
    lines += FALLBACK_LINES[len(lines):3]
    tasks = [clip(t, 40) for t in (raw.get("tasks_eaten") or []) if str(t).strip()][:3]
    tasks += FALLBACK_TASKS[len(tasks):3]
    return {
        "is_resume": True,
        "job_title": fix_acronyms(clip(fallback_title, 60)) if fallback_title else fix_acronyms(clip(clean_title(raw.get("job_title")) or "Professional", 40)),
        "automation_score": score,
        "replacement_name": clip(raw.get("replacement_name") or "JobGPT Pro v7.2", 24).upper(),
        "resume_words": rwords,
        "boss_lines": lines,
        "tasks_eaten": tasks,
        "human_skills": human,
        "power_ups": pups,
        "days": compute_days(score),
    }


class StepError(Exception):
    def __init__(self, code: str):
        super().__init__(code)
        self.code = code




UNEMPLOYED_RE = re.compile(r"\b(?:unemployed|jobless|between jobs|job ?seeker|job ?seeking|looking for (?:a )?(?:work|job|new job|opportunit\w*)|"
    r"laid off|currently not working|not currently working|currently unemployed|open to work|no job|out of work|without (?:a )?job|seeking (?:new )?(?:employment|opportunities)|"
    r"career break|desempleado|desempleada|sin trabajo|sin empleo|en paro|buscando (?:trabajo|empleo)|ch[oô]meur|ch[oô]meuse|au ch[oô]mage|sans emploi|"
    r"en recherche d.emploi|demandeur d.emploi|arbeitslos|arbeitssuchend|jobsuchend|ohne job|desempregad[oa]|sem emprego|procurando emprego|disoccupat[oa]|senza lavoro|"
    r"werkloos|werkzoekend|pengangguran|tidak bekerja|i[sş]siz|bezrobotn\w*|безработн\w*|без работы|berozgar|बेरोजगार|बेरोज़गार)\b|無職|失业|失業|待业|求职中|실업|백수|عاطل",
    re.IGNORECASE)

GENERIC_HIRE_PUPS = [
    {"skill": "AI-POWERED APPLICATIONS", "why": "Tailor every application in minutes, not hours.", "first_step": "Rewrite one application with an AI assistant."},
    {"skill": "PORTFOLIO PROJECT", "why": "Showing the work beats listing it.", "first_step": "Ship one small project and post it."},
    {"skill": "WARM NETWORKING", "why": "Most hires start with a real conversation.", "first_step": "Message three people for a 15-minute chat."},
]

HIRE_PROMPT = """You help a job seeker get hired in their field. Read their resume and reply with JSON ONLY:
{"field": "their field, max 4 words", "power_ups": [{"skill": "max 4 words, in-demand in their field", "why": "max 12 words, warm and encouraging", "first_step": "max 9 words, a concrete thing to do this week"}]}
Exactly 3 power_ups. Warm, playful, practical. Never mention money, failure or laziness."""


def is_unemployed(text: str) -> bool:
    return bool(UNEMPLOYED_RE.search(unicodedata.normalize("NFC", text or "")))


async def unemployed_result(content: str, quick: bool, typed: str) -> dict:
    pups = GENERIC_HIRE_PUPS
    if not quick:
        try:
            data = extract_json(await llm_once(HIRE_PROMPT, f"RESUME TEXT:\n\"\"\"\n{content}\n\"\"\"\n\nRespond with JSON only."))
            got = [{"skill": clip(words(p.get("skill"), 6), 40).upper(), "why": words(p.get("why"), 12), "first_step": words(p.get("first_step"), 9)}
                   for p in (data.get("power_ups") or []) if isinstance(p, dict) and p.get("skill")][:3]
            pups = got + GENERIC_HIRE_PUPS[len(got):3]
        except Exception as e:
            logger.warning("HIRE_PUPS %s", getattr(e, "code", type(e).__name__))
    return {"is_resume": True, "unemployed": True, "mode": "quick" if quick else "full", "days": None,
            "job_title": title_case(clip(typed, 60)) if typed else "Job seeker",
            "power_ups": [dict(p) for p in pups], "tools": [], "human_skills": [], "score_id": None, "rank": None, "team_code": None}


def client_ip(request) -> str:
    if request is None:
        return "?"
    cf = (request.headers.get("cf-connecting-ip") or "").strip()
    if cf:
        return cf
    parts = [p.strip() for p in (request.headers.get("x-forwarded-for") or "").split(",") if p.strip()]
    if len(parts) > TRUSTED_PROXY_HOPS:
        return parts[-(TRUSTED_PROXY_HOPS + 1)]
    return parts[0] if parts else (request.client.host if request.client else "?")


def scan_allowed(ip: str) -> bool:
    now = time.time()
    hits = [t for t in _scan_usage.get(ip, []) if now - t < 86400]
    ok = len(hits) < SCAN_LIMIT_DAY and sum(1 for t in hits if now - t < 60) < SCAN_LIMIT_MINUTE
    if ok:
        hits.append(now)
    _scan_usage[ip] = hits
    return ok


def fix_acronyms(s: str) -> str:
    def word(m):
        u = m.group(0).upper()
        return "SaaS" if u == "SAAS" else u if u in ACRONYMS else m.group(0)
    return re.sub(r"[^\W\d_](?:[^\W_]|&)*", word, str(s or ""))




def clean_title(s: str) -> str:
    s = unicodedata.normalize("NFC", str(s or ""))
    s = re.sub(r"[^\w\s&/'+#().,-]", " ", s)
    return re.sub(r"\s+", " ", s).strip()


LLM_MODEL = "claude-haiku-5-5"


async def llm_once(system: str, msg: str, timeout: float = 0, max_tokens: int = 1600, on_text=None) -> str:
    chat = LlmChat(api_key=EMERGENT_LLM_KEY, session_id=str(uuid.uuid4()),
                   system_message=system).with_model("anthropic", LLM_MODEL).with_params(max_tokens=max_tokens, extra_body={"thinking": {"type": "disabled"}})

    async def run():
        out = []
        async for ev in chat.stream_message(UserMessage(text=msg)):
            if isinstance(ev, TextDelta):
                out.append(ev.content)
                if on_text:
                    on_text(out)
            elif isinstance(ev, StreamDone):
                break
        return "".join(out)
    try:
        return await asyncio.wait_for(run(), timeout or LLM_TIMEOUT)
    except asyncio.TimeoutError:
        raise StepError("LLM_TIMEOUT")
    except StepError:
        raise
    except Exception as e:
        logger.error("LLM_ERROR %s", type(e).__name__)
        raise StepError("LLM_ERROR")


BOSS0 = re.compile(r'"boss_lines"\s*:\s*\[\s*"((?:[^"\\]|\\.)*)"')


def boss_watcher(on_boss):
    # Fires once with the first roast line as soon as it has streamed in, so its voice is made while the rest of the JSON arrives.
    state = {"done": False, "n": 0}

    def watch(out):
        state["n"] += 1
        if state["done"] or not on_boss or state["n"] % 4:
            return
        m = BOSS0.search("".join(out))
        if m:
            state["done"] = True
            try:
                on_boss(full_line(json.loads(f'"{m.group(1)}"')))
            except Exception:
                pass
    return watch


async def ask_boss(text: str, quick: bool = False, candidates=None, on_boss=None) -> dict:
    system = QUICK_PROMPT if quick else SYSTEM_PROMPT
    label = "JOB TITLE TYPED" if quick else "RESUME TEXT"
    cands = "\n".join(f"- {c['name']}: {', '.join(c['tasks'])}" for c in candidates or []) or "(none)"
    msg = f"{label}:\n\"\"\"\n{text}\n\"\"\"\n\nCANDIDATE AI TOOLS:\n{cands}\n\nRespond with JSON only."
    mt = 1100 if quick else 1800
    try:
        raw_text = await llm_once(system, msg, max_tokens=mt, on_text=boss_watcher(on_boss))
    except StepError as e:
        logger.warning("%s on first try, retrying", e.code)
        raw_text = await llm_once(system, msg, max_tokens=mt)
    try:
        data = extract_json(raw_text)
    except (ValueError, json.JSONDecodeError):
        logger.warning("JSON_PARSE on first try, retrying")
        try:
            data = extract_json(await llm_once(system, msg + "\n\nReturn ONLY valid JSON matching the schema.", max_tokens=mt + 400))
        except (ValueError, json.JSONDecodeError):
            raise StepError("JSON_PARSE")
    if not isinstance(data, dict):
        raise StepError("JSON_PARSE")
    return data


@api.get("/logos/{name}")
async def logo(name: str):
    if not re.fullmatch(r"[A-Za-z0-9_.-]+\.png", name) or not (LOGO_DIR / name).is_file():
        raise HTTPException(404, "Not found")
    return FileResponse(LOGO_DIR / name, headers={"Cache-Control": "public, max-age=86400"})


@api.get("/")
async def root():
    return {"message": "INSERT COIN"}


@api.post("/analyze")
async def analyze(file: Optional[UploadFile] = File(None), text: Optional[str] = Form(None),
                  team_code: Optional[str] = Form(None), job_title: Optional[str] = Form(None),
                  request: Request = None):
    if not scan_allowed(client_ip(request)):
        logger.warning("RATE_LIMIT analyze")
        raise HTTPException(429, {"code": "RATE_LIMIT"})
    content = ""
    quick = job_title is not None
    if quick:
        content = unicodedata.normalize("NFC", job_title).strip()[:60]
        if len(clean_title(content)) < 2:
            return {"is_resume": True, "is_real_job": False, "mode": "quick"}
    elif file is not None:
        data = await file.read()
        if len(data) > 8 * 1024 * 1024:
            raise HTTPException(413, "FILE TOO BIG. MAX 8MB.")
        try:
            reader = PdfReader(io.BytesIO(data))
            content = "\n".join((p.extract_text() or "") for p in reader.pages[:8])
        except Exception:
            raise HTTPException(400, "COULD NOT READ THAT PDF. TRY PASTING INSTEAD.")
        del data
    elif text:
        content = text
    content = content.strip()[:15000]
    if not quick and len(content) < 40:
        return {"is_resume": False, "reason": "no_text" if file is not None else "too_short", "mode": "full"}
    if is_unemployed(content if quick else content[:1200]):
        try:
            return await unemployed_result(content, quick, clean_title(job_title) if quick else "")
        finally:
            content = None
    t0 = time.perf_counter()
    try:
        candidates = candidate_tools(content)
    except Exception as e:
        logger.error("TOOL_MATCH %s", type(e).__name__)
        candidates = []
    t_llm = time.perf_counter()
    try:
        def pre_voice(line):
            if line and len(line.split()) <= 10 and not re.search(r"\d", line):
                asyncio.ensure_future(voice_clip("bot", line, client_ip(request)))
        raw = await ask_boss(content, quick, candidates, on_boss=pre_voice)
    except StepError as e:
        logger.error("analyze failed: %s", e.code)
        raise HTTPException(502, {"code": e.code})
    except Exception as e:
        logger.error("analyze failed: LLM_ERROR %s", type(e).__name__)
        raise HTTPException(502, {"code": "LLM_ERROR"})
    finally:
        content = None
    t_ai = time.perf_counter()
    if quick and raw.get("is_real_job") is not False:
        raw["is_resume"] = True
    try:
        result = sanitize(raw, clean_title(job_title) if quick else "")
    except Exception as e:
        logger.error("analyze failed: SANITIZE %s", type(e).__name__)
        raise HTTPException(502, {"code": "SANITIZE"})
    if result.get("job_title"):
        result["job_title"] = title_case(result["job_title"])
    if result.get("is_resume") and result.get("is_real_job") is not False:
        try:
            try:
                base = int(float(raw.get("automation_score", 50)))
            except (TypeError, ValueError):
                base = 50
            result["tools"] = sanitize_tools(raw.get("replacements"), candidates, base)
        except Exception as e:
            logger.error("TOOL_MATCH %s", type(e).__name__)
            result["tools"] = []
        if result["tools"]:
            result["days"] = result["tools"][0]["days"]
            result["replacement_name"] = result["tools"][0]["name"]
        await shorten_spoken(result)
    result["mode"] = "quick" if quick else "full"
    ms = lambda a, b: round((b - a) * 1000)
    timing = {"ai": ms(t_llm, t_ai), "match": ms(t0, t_llm) + ms(t_ai, time.perf_counter())}
    logger.info("SCAN_MS mode=%s model=%s ai=%d match=%d", result["mode"], LLM_MODEL, timing["ai"], timing["match"])
    if not result["is_resume"] or result.get("is_real_job") is False:
        return result
    result["score_id"], result["rank"], result["team_code"] = None, None, None
    try:
        code = (team_code or "").strip().upper() or None
        if code and not await db.teams.find_one({"code": code}):
            code = None
        cap = sum(int(p.get("days_bonus") or (120, 180, 240)[i % 3]) for i, p in enumerate(result.get("power_ups", [])))
        if not (result["mode"] in ("quick", "full")
                and isinstance(result["days"], int) and 0 < result["days"] <= 20000 and 0 < len(result["job_title"]) <= 60):
            raise ValueError("invalid score")
        score = Score(job_title=result["job_title"], days=result["days"],
                      mode=result["mode"], team_code=code, base_days=result["days"], bonus_cap=cap, created_at=now_iso())
        res = await db.scores.insert_one(score.to_mongo())
        result["score_id"] = str(res.inserted_id)
        result["rank"] = await db.scores.count_documents({"days": {"$gt": result["days"]}}) + 1
        result["team_code"] = code
    except Exception as e:
        logger.error("DB_SAVE %s", type(e).__name__)
    timing["server_total"] = ms(t0, time.perf_counter())
    result["timing"] = timing
    logger.info("SCAN_MS total=%d", timing["server_total"])
    return result


async def top_scores(query: dict, limit: int):
    cur = db.scores.find(query).sort([("days", -1), ("created_at", 1)]).limit(limit)
    return [Score.from_mongo(d).model_dump(include={"id", "job_title", "days", "mode", "created_at"}) for d in await cur.to_list(limit)]


@api.get("/leaderboard")
async def leaderboard():
    return {"scores": await top_scores({}, 5)}


VOICE_DIR = ROOT_DIR / "voice_cache"
VOICE_DIR.mkdir(exist_ok=True)
WORKER_STYLE = ("Casual, warm, conversational guy in his late twenties talking to a coworker at his desk. Natural and expressive, "
                "slightly faster than normal pace, relaxed with real emotion and light nervous humour. Not an announcer, not a narrator. "
                "Treat ellipses as short hesitations and dashes as quick breaks.")
VOICES = {"you": ("ash", 1.0, "gpt-4o-mini-tts", WORKER_STYLE), "bot": ("sage", 0.92, "tts-1", None), "tool": ("fable", 0.88, "tts-1", None)}
_voice_jobs = {}


class VoiceLine(BaseModel):
    model_config = ConfigDict(extra="forbid")
    who: str
    text: str


class VoiceBatch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    lines: List[VoiceLine] = Field(max_length=16)


VOICE_LIMIT, VOICE_WINDOW = 200, 3600
_voice_usage = {}


def tts_clean(text: str) -> str:
    t = unicodedata.normalize("NFC", str(text or "")).replace("*", "")
    t = re.sub(r"[\u2018\u2019]", "'", t)
    t = re.sub(r"[\u201C\u201D]", '"', t)
    t = re.sub(r"\s*&\s*", " and ", t)
    t = re.sub(r"(?<=[^\W\d_])/(?=[^\W\d_])", " ", t)
    t = "".join(c if (c.isalnum() or c.isspace() or c in ".,!?;:'\"()-—…%$€£#+") else " " for c in t)
    return re.sub(r"\s+", " ", t).strip()[:400]


def voice_key(who: str, text: str):
    if who not in VOICES:
        raise ValueError("unknown speaker")
    voice, speed, model, style = VOICES[who]
    text = tts_clean(text)
    tag = f"v2|{who}|{voice}|{speed}|{text}" if model == "tts-1" else f"v2|{who}|{model}|{voice}|{style}|{text}"
    return hashlib.sha1(tag.encode()).hexdigest()[:24], voice, speed, model, style, text


def voice_allowed(ip: str) -> bool:
    now = time.time()
    hits = [t for t in _voice_usage.get(ip, []) if now - t < VOICE_WINDOW]
    ok = len(hits) < VOICE_LIMIT
    if ok:
        hits.append(now)
    _voice_usage[ip] = hits
    return ok


async def voice_clip(who: str, text: str, ip: str):
    from emergentintegrations.llm.openai import OpenAITextToSpeech
    key, voice, speed, model, style, text = voice_key(who, text)
    path, meta = VOICE_DIR / f"{key}.mp3", VOICE_DIR / f"{key}.json"
    want = {"who": who, "voice": voice, "text": text}
    if path.exists() and meta.exists():
        try:
            if json.loads(meta.read_text()) == want:
                return key
        except ValueError:
            pass
    if not voice_allowed(ip):
        return None
    if key not in _voice_jobs:
        async def gen():
            tts = OpenAITextToSpeech(api_key=EMERGENT_LLM_KEY)
            opts = {"instructions": style} if style else {"speed": speed}
            audio = await asyncio.wait_for(tts.generate_speech(text=text, model=model, voice=voice, **opts), 15)
            path.write_bytes(audio)
            meta.write_text(json.dumps(want))
        _voice_jobs[key] = asyncio.ensure_future(gen())
    try:
        await _voice_jobs[key]
    finally:
        _voice_jobs.pop(key, None)
    return key


_llm_warm = {"at": 0.0}


async def warm_llm():
    # A request with max_tokens=0 is rejected before any generation (nothing billed) but opens the AI connection.
    if time.time() - _llm_warm["at"] < 60:
        return
    _llm_warm["at"] = time.time()
    chat = LlmChat(api_key=EMERGENT_LLM_KEY, session_id=str(uuid.uuid4()), system_message="warmup").with_model("anthropic", LLM_MODEL).with_params(max_tokens=0)
    try:
        async def go():
            async for _ in chat.stream_message(UserMessage(text="warmup")):
                break
        await asyncio.wait_for(go(), 8)
    except Exception:
        pass


@api.get("/warmup")
async def warmup():
    # Wakes the server before the first scan: DB connection, tool index, voice client module and AI connection. No paid AI call.
    import emergentintegrations.llm.openai  # noqa: F401
    await db.command("ping")
    candidate_tools("warmup")
    asyncio.ensure_future(warm_llm())
    return {"ok": True, "tools": len(AI_TOOLS)}


@api.post("/voice/batch")
async def voice_batch(body: VoiceBatch, request: Request):
    ip = client_ip(request)

    async def one(line):
        return await voice_clip(line.who, line.text, ip) if line.text.strip() else None
    res = await asyncio.gather(*[one(l) for l in body.lines], return_exceptions=True)
    clips = [r if isinstance(r, str) else None for r in res]
    for r in res:
        if isinstance(r, Exception):
            logging.warning("voice failed: %s", type(r).__name__)
    meta = [{"who": l.who, "voice": VOICES[l.who][0], "text": tts_clean(l.text)} if c else None for l, c in zip(body.lines, clips)]
    return {"clips": clips, "meta": meta}


@api.get("/voice/{key}.mp3")
async def voice_file(key: str):
    if not re.fullmatch(r"[0-9a-f]{24}", key) or not (VOICE_DIR / f"{key}.mp3").exists():
        raise HTTPException(404, "Not found")
    return FileResponse(VOICE_DIR / f"{key}.mp3", media_type="audio/mpeg", headers={"Cache-Control": "public, max-age=31536000, immutable"})


@api.post("/scores/{score_id}/boost")
async def boost_score(score_id: str, body: Boost):
    if not ObjectId.is_valid(score_id):
        raise HTTPException(404, "Score not found")
    doc = await db.scores.find_one({"_id": ObjectId(score_id)})
    if not doc:
        raise HTTPException(404, "Score not found")
    base = int(doc.get("base_days") or doc["days"])
    cap = int(doc.get("bonus_cap") or 0)
    days = max(base, min(base + cap, int(body.days)))
    await db.scores.update_one({"_id": doc["_id"]}, {"$set": {"days": days}})
    rank = await db.scores.count_documents({"days": {"$gt": days}}) + 1
    return {"days": days, "rank": rank}


def make_code():
    return "".join(random.choices("ABCDEFGHJKLMNPQRSTUVWXYZ23456789", k=6))


@api.post("/teams")
async def create_team(body: TeamCreate):
    code = make_code()
    while await db.teams.find_one({"code": code}):
        code = make_code()
    name = clip(re.sub(r"[^\w &.\-]", "", body.name or "").upper() or f"TEAM {code}", 20)
    team = Team(code=code, name=name, created_at=now_iso())
    await db.teams.insert_one(team.to_mongo())
    return team.model_dump(exclude={"id"})


async def get_team_or_404(code: str) -> Team:
    t = Team.from_mongo(await db.teams.find_one({"code": code.upper()}))
    if not t:
        raise HTTPException(404, "TEAM NOT FOUND")
    return t


@api.get("/teams/{code}")
async def get_team(code: str):
    t = await get_team_or_404(code)
    return {"code": t.code, "name": t.name, "scores": await top_scores({"team_code": t.code}, 50)}


@api.post("/teams/{code}/join")
async def join_team(code: str, body: JoinTeam):
    t = await get_team_or_404(code)
    if not ObjectId.is_valid(body.score_id):
        raise HTTPException(400, "BAD SCORE")
    r = await db.scores.update_one({"_id": ObjectId(body.score_id)}, {"$set": {"team_code": t.code}})
    if r.matched_count == 0:
        raise HTTPException(404, "SCORE NOT FOUND")
    return {"ok": True}


# ---------- OG image + share pages ----------
FONT_DIR = ROOT_DIR / "fonts"
PAL = {"K": "#000000", "N": "#1D2B53", "P": "#7E2553", "L": "#C2C3C7", "W": "#FFF1E8", "R": "#FF004D",
       "O": "#FFA300", "Y": "#FFEC27", "G": "#00E436", "B": "#29ADFF", "M": "#FF77A8"}
BOSS = ['.......RR.......', '.......KK.......', '...KKKKKKKKKK...', '..KLLLLLLLLLLK..', '..KLKKKKKKKKLK..',
        '..KLKRRKKRRKLK..', '..KLKRRKKRRKLK..', '..KLKKKKKKKKLK..', '..KLKGGGGGGKLK..', '..KLKKKKKKKKLK..',
        '..KLLLLLLLLLLK..', '...KKKKKKKKKK...', '.....KLLLLK.....', '..KKKLLLLLLKKK..', '.KLLLLLLLLLLLLK.',
        '.KKKKKKKKKKKKKK.']
BOSS_COL = {"L": "#C2C3C7", "K": "#1D2B53", "R": "#FF004D", "G": "#00E436"}
SAMPLE_ROWS = [("Designer", 1204), ("Sales Rep", 880), ("HR Manager", 655), ("Accountant", 412)]


def fr(size, w=600):
    return ImageFont.truetype(str(FONT_DIR / "Audiowide-Regular.ttf"), size)


def nu(size):
    f = ImageFont.truetype(str(FONT_DIR / "Exo2-var.ttf"), size)
    f.set_variation_by_axes([800])
    return f


ACRONYMS = {"AI", "UGC", "HR", "UX", "UI", "IT", "QA", "VP", "PR", "PM", "ML", "SEO", "CEO", "CFO", "CTO", "COO", "CMO", "CIO", "SDR", "BDR",
            "II", "III", "IV", "R&D", "B2B", "GTM", "CRM", "ERP", "FP&A", "DEVOPS"}


SMALL_WORDS = {"of", "and", "the", "for", "at", "in", "to", "a", "an", "on", "or"}


def title_case(s: str) -> str:
    n = [0]
    def word(m):
        w, u = m.group(0), m.group(0).upper()
        i = n[0]; n[0] += 1
        if u == "SAAS":
            return "SaaS"
        if u in ACRONYMS:
            return u
        if any(c.islower() for c in w) and any(c.isupper() for c in w[1:]):
            return w
        if i and w.lower() in SMALL_WORDS:
            return w.lower()
        return w.capitalize()
    return re.sub(r"[^\W\d_](?:[^\W_]|&)*", word, str(s or ""))


def render_og(rows, team_name: Optional[str], host: str) -> bytes:
    img = Image.new("RGB", (1200, 627), "#120E1C")
    d = ImageDraw.Draw(img)
    stops = [(0, (43, 31, 92)), (0.45, (106, 58, 142)), (0.72, (194, 92, 142)), (1, (242, 154, 107))]
    for y in range(627):
        f = y / 626
        for (p0, c0), (p1, c1) in zip(stops, stops[1:]):
            if p0 <= f <= p1:
                k = (f - p0) / (p1 - p0)
                d.line([(0, y), (519, y)], fill=tuple(int(c0[j] + (c1[j] - c0[j]) * k) for j in range(3)))
                break
    rnd = random.Random(7)
    for x, h in [(10, 200), (110, 290), (215, 170), (300, 330), (405, 240)]:
        d.rectangle([x, 627 - h, x + 88, 626], fill="#17112A")
        for wy in range(627 - h + 16, 610, 24):
            for wx in range(x + 10, x + 76, 20):
                if rnd.random() > 0.72:
                    d.rectangle([wx, wy, wx + 8, wy + 10], fill="#FFD27A" if rnd.random() > 0.2 else "#8FE3FF")
    d.text((44, 44), "Days Before AI", font=fr(30), fill="#FFF4EA")
    d.text((44, 84), "Takes Your Job", font=fr(30), fill="#FFB067")
    d.text((44, 80), "Takes Your Job", font=fr(30), fill="#FFB067")
    y = 300
    for line in ["Who in your", "team goes", "first?"]:
        d.text((44, y), line, font=fr(54, 700), fill="#FFF4EA")
        y += 60
    d.text((44, 500), clip(host.lower(), 34), font=nu(22), fill="#FFF4EA")
    x0, x1 = 568, 1152
    d.text((x0, 44), "Office hi-scores", font=fr(34), fill="#FFF4EA")
    if team_name:
        d.text((x1 - d.textlength(clip(team_name, 22), font=nu(20)), 56), clip(team_name, 22), font=nu(20), fill="#CFC3DD")
    hy = 108
    for cx, lbl in [(14, "RANK"), (94, "JOB")]:
        d.text((x0 + cx, hy), lbl, font=nu(17), fill="#CFC3DD")
    d.text((x1 - 14 - d.textlength("DAYS", font=nu(17)), hy), "DAYS", font=nu(17), fill="#CFC3DD")
    ranks = ["1st", "2nd", "3rd", "4th", "5th"]
    ry = hy + 34
    for i, (job, days) in enumerate(rows[:5]):
        me = job == "???"
        if me or i % 2 == 0:
            d.rounded_rectangle([x0, ry - 6, x1, ry + 44], radius=16, fill="#FFB067" if me else "#1F1A2B")
        col = "#2A1608" if me else "#FFF4EA"
        d.text((x0 + 14, ry), ranks[i], font=fr(28), fill=col if me else ("#FFB067" if i == 0 else "#CFC3DD"))
        d.text((x0 + 94, ry + 2), clip(title_case(job), 26), font=nu(26), fill=col)
        ds = f"{days:,}" if isinstance(days, int) else str(days)
        d.text((x1 - 14 - d.textlength(ds, font=fr(28)), ry), ds, font=fr(28), fill=col)
        ry += 58
    d.text((x0, 560), "Tag the colleague you think goes first.", font=nu(22), fill="#CFC3DD")
    buf = io.BytesIO()
    img.save(buf, format="PNG", optimize=True)
    return buf.getvalue()


def req_host(request: Request) -> str:
    h = (request.headers.get("x-forwarded-host") or "").split(",")[0].strip()
    return h if re.fullmatch(r"[A-Za-z0-9.-]{1,253}(:\d{1,5})?", h) else request.url.netloc


@api.get("/og/default.png")
async def og_default(request: Request):
    return Response(render_og(SAMPLE_ROWS + [("???", "????")], None, req_host(request)), media_type="image/png",
                    headers={"Cache-Control": "public, max-age=3600"})


@api.get("/og/team/{code}.png")
async def og_team(code: str, request: Request):
    t = await get_team_or_404(code)
    rows = [(s["job_title"], s["days"]) for s in await top_scores({"team_code": t.code}, 5)]
    rows = rows or [("???", "????")]
    return Response(render_og(rows, t.name, req_host(request)), media_type="image/png", headers={"Cache-Control": "public, max-age=300"})


def share_html(target: str, image: str, title: str, desc: str) -> str:
    js_target = json.dumps(target).replace("<", "\\u003c")
    target, image, title, desc = (html.escape(x, quote=True) for x in (target, image, title, desc))
    return f"""<!doctype html><html><head><meta charset="utf-8"><title>{title}</title>
<meta property="og:type" content="website"><meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}"><meta property="og:image" content="{image}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="627">
<meta property="og:url" content="{target}"><meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{image}"><meta http-equiv="refresh" content="0;url={target}">
</head><body style="background:#120E1C;color:#FFF4EA;font-family:sans-serif">
<a href="{target}" style="color:#FFEC27">INSERT RESUME TO START</a><script>location.replace({js_target})</script></body></html>"""


@api.get("/share", response_class=HTMLResponse)
async def share_default(request: Request):
    b = f"https://{req_host(request)}"
    return share_html(f"{b}/", f"{b}/api/og/default.png", "Days Before AI Takes Your Job",
                      "Insert your resume. The AI boss tells you how many days you have left. Then gives you power-ups.")


@api.get("/share/team/{code}", response_class=HTMLResponse)
async def share_team(code: str, request: Request):
    t = await get_team_or_404(code)
    b = f"https://{req_host(request)}"
    return share_html(f"{b}/?team={t.code}", f"{b}/api/og/team/{t.code}.png",
                      f"{t.name}: Who in your team goes first?",
                      "2P mode unlocked. Insert your resume and join the office hi-score table.")


app.include_router(api)
app.add_middleware(GZipMiddleware, minimum_size=1000)
app.add_middleware(CORSMiddleware, allow_credentials=True, allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
                   allow_methods=["*"], allow_headers=["*"])


@app.on_event("startup")
async def startup():
    await db.scores.create_index([("days", -1)])
    await db.scores.create_index("team_code")
    await db.teams.create_index("code", unique=True)
    await db.scores.update_many({"initials": {"$exists": True}}, {"$unset": {"initials": ""}})
    await warmup()


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
