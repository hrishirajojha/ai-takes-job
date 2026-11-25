import io
import os
import re
import json
import uuid
import random
import string
import logging
from pathlib import Path
from datetime import datetime, timezone
from typing import Annotated, Optional, List

from dotenv import load_dotenv
from fastapi import FastAPI, APIRouter, UploadFile, File, Form, HTTPException, Request
from fastapi.responses import Response, HTMLResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, BeforeValidator, ConfigDict
from bson import ObjectId
from pypdf import PdfReader
from PIL import Image, ImageDraw, ImageFont
from emergentintegrations.llm.chat import LlmChat, UserMessage, TextDelta, StreamDone

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

client = AsyncIOMotorClient(os.environ['MONGO_URL'])
db = client[os.environ['DB_NAME']]
EMERGENT_LLM_KEY = os.environ['EMERGENT_LLM_KEY']

app = FastAPI()
api = APIRouter(prefix="/api")
logger = logging.getLogger("daysbeforeai")
logging.basicConfig(level=logging.INFO)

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
    initials: str
    job_title: str
    days: int
    mode: str = "full"
    team_code: Optional[str] = None
    created_at: str


class Team(BaseDocument):
    code: str
    name: str
    created_at: str


class TeamCreate(BaseModel):
    name: Optional[str] = ""


class JoinTeam(BaseModel):
    score_id: str


SYSTEM_PROMPT = """You are the AI BOSS in a deadpan 1980s arcade comedy game called "Days Before AI Takes Your Job".
You read a person's resume and respond with JSON ONLY. No prose, no markdown fences.

Return exactly this shape:
{
  "is_resume": true or false,
  "initials": "3 uppercase letters from their name, else 'YOU'",
  "job_title": "their current or most recent title, short (max 28 chars)",
  "automation_score": 0-100 integer (how much of this job's day-to-day tasks current AI can realistically do today),
  "replacement_name": "a funny fake AI product named after their job, e.g. CampaignGPT Pro v7.2 (max 24 chars)",
  "resume_words": ["5 real words or short phrases copied from their resume, max 18 chars each, buzzwords preferred"],
  "boss_lines": ["3 deadpan mid-career roasts about the JOB, max 90 chars each"],
  "tasks_eaten": ["3 tasks from their role AI already does, max 40 chars each"],
  "human_skills": ["2-3 things in their profile AI can't do well, MAX 4 WORDS each, e.g. 'Client wishes'"],
  "power_ups": [{"skill": "skill name, MAX 5 WORDS", "why": "why it helps, MAX 12 WORDS", "first_step": "ONE concrete action this week, MAX 14 WORDS", "days_bonus": integer 60-400 (how many extra days this skill would REALLY buy this role; vary them, most protective skill highest)}, x3]
}

Tone: deadpan mid-career office humour (appraisals, reorgs, status updates, back-to-back meetings, "per my last email", quarterly decks).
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
  "initials": "YOU",
  "job_title": "cleaned, standard version of what they typed: fix typos, Title Case, max 30 chars",
  "automation_score": 0-100 integer (how much of this job's typical day-to-day tasks current AI can realistically do today),
  "replacement_name": "a funny fake AI product named after the job, e.g. CampaignGPT Pro v7.2 (max 24 chars)",
  "resume_words": ["5 buzzwords typical for this role, max 18 chars each"],
  "boss_lines": ["3 deadpan mid-career roasts about what this JOB typically does, max 90 chars each"],
  "tasks_eaten": ["3 tasks this role typically does that AI already does, max 40 chars each"],
  "human_skills": ["2-3 things people in this role do that AI can't do well, MAX 4 WORDS each"],
  "power_ups": [{"skill": "skill name, MAX 5 WORDS", "why": "why it helps, MAX 12 WORDS", "first_step": "ONE concrete action this week, MAX 14 WORDS", "days_bonus": integer 60-400 (how many extra days this skill would REALLY buy this role; vary them, most protective skill highest)}, x3]
}

Tone: deadpan mid-career office humour (appraisals, reorgs, status updates, back-to-back meetings, "per my last email", quarterly decks).
Mock the JOB and corporate habits, never the PERSON. Never comment on age, gender, ethnicity, religion, health, appearance, location or salary.
Base everything on what this role typically does. Power-ups must be specific to the role and genuinely useful: name real tools/methods.
Be honest with automation_score: routine desk/content/analysis roles score higher, hands-on, regulated, physical or deeply relational roles score lower.
If is_real_job is false, return {"is_real_job": false} only."""


def now_iso():
    return datetime.now(timezone.utc).isoformat()


def compute_days(score: int) -> int:
    d = round(60 + ((100 - score) / 100) ** 1.6 * 3600)
    return max(30, min(9999, d))


def clip(s, n):
    s = str(s or "").strip()
    return s if len(s) <= n else s[: n - 1].rstrip() + "…"


def extract_json(text: str) -> dict:
    t = text.strip()
    t = re.sub(r"^```(?:json)?|```$", "", t, flags=re.M).strip()
    a, b = t.find("{"), t.rfind("}")
    if a == -1 or b == -1:
        raise ValueError("no json")
    return json.loads(t[a: b + 1])


def words(s, n):
    w = str(s or "").split()
    return " ".join(w[:n]).rstrip(",;:-") if len(w) > n else " ".join(w)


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


def sanitize(raw: dict) -> dict:
    if raw.get("is_real_job") is False:
        return {"is_resume": True, "is_real_job": False}
    if not raw.get("is_resume"):
        return {"is_resume": False}
    initials = re.sub(r"[^A-Z]", "", str(raw.get("initials", "")).upper())[:3]
    if len(initials) != 3:
        initials = "YOU"
    score = max(0, min(100, int(float(raw.get("automation_score", 50)))))
    pups = []
    for p in (raw.get("power_ups") or [])[:3]:
        if isinstance(p, dict):
            pups.append({"skill": clip(words(p.get("skill"), 5), 40).upper(), "why": words(p.get("why"), 12),
                         "first_step": words(p.get("first_step"), 14), "days_bonus": bonus(p.get("days_bonus"))})
    pups += FALLBACK_PUPS[len(pups):3]
    rwords = [clip(w, 18).upper() for w in (raw.get("resume_words") or []) if str(w).strip()][:5]
    while len(rwords) < 5:
        rwords.append(["SYNERGY", "STAKEHOLDERS", "Q3 ROADMAP", "STATUS UPDATE", "PER MY LAST EMAIL"][len(rwords)])
    human = [words(h, 4) for h in (raw.get("human_skills") or []) if str(h).strip()][:3] or ["Reading the room"]
    lines = [clip(b, 90) for b in (raw.get("boss_lines") or []) if str(b).strip()][:3]
    lines += FALLBACK_LINES[len(lines):3]
    tasks = [clip(t, 40) for t in (raw.get("tasks_eaten") or []) if str(t).strip()][:3]
    tasks += FALLBACK_TASKS[len(tasks):3]
    return {
        "is_resume": True,
        "initials": initials,
        "job_title": clip(raw.get("job_title") or "Professional", 30).upper(),
        "automation_score": score,
        "replacement_name": clip(raw.get("replacement_name") or "JobGPT Pro v7.2", 24).upper(),
        "resume_words": rwords,
        "boss_lines": lines,
        "tasks_eaten": tasks,
        "human_skills": human,
        "power_ups": pups,
        "days": compute_days(score),
    }


async def ask_boss(text: str, quick: bool = False) -> dict:
    chat = LlmChat(api_key=EMERGENT_LLM_KEY, session_id=str(uuid.uuid4()),
                   system_message=QUICK_PROMPT if quick else SYSTEM_PROMPT).with_model("anthropic", "claude-opus-5-5")
    label = "JOB TITLE TYPED" if quick else "RESUME TEXT"
    out = []
    async for ev in chat.stream_message(UserMessage(text=f"{label}:\n\"\"\"\n{text}\n\"\"\"\nRespond with JSON only.")):
        if isinstance(ev, TextDelta):
            out.append(ev.content)
        elif isinstance(ev, StreamDone):
            break
    return extract_json("".join(out))


@api.get("/")
async def root():
    return {"message": "INSERT COIN"}


@api.post("/analyze")
async def analyze(file: Optional[UploadFile] = File(None), text: Optional[str] = Form(None),
                  team_code: Optional[str] = Form(None), job_title: Optional[str] = Form(None),
                  initials: Optional[str] = Form(None)):
    content = ""
    quick = job_title is not None
    if quick:
        content = job_title.strip()[:60]
        if len(content) < 2:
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
        return {"is_resume": False}
    try:
        raw = await ask_boss(content, quick)
        if quick and raw.get("is_real_job") is not False:
            raw["is_resume"] = True
        result = sanitize(raw)
    except Exception as e:
        logger.error("boss failed: %s", type(e).__name__)
        raise HTTPException(502, "THE BOSS IS IN A MEETING. TRY AGAIN.")
    finally:
        content = None
    result["mode"] = "quick" if quick else "full"
    if not result["is_resume"] or result.get("is_real_job") is False:
        return result
    picked = re.sub(r"[^A-Z]", "", (initials or "").upper())[:3]
    if len(picked) == 3:
        result["initials"] = picked
    code = (team_code or "").strip().upper() or None
    if code and not await db.teams.find_one({"code": code}):
        code = None
    score = Score(initials=result["initials"], job_title=result["job_title"], days=result["days"],
                  mode=result["mode"], team_code=code, created_at=now_iso())
    res = await db.scores.insert_one(score.to_mongo())
    result["score_id"] = str(res.inserted_id)
    result["team_code"] = code
    return result


async def top_scores(query: dict, limit: int):
    cur = db.scores.find(query).sort([("days", -1), ("created_at", 1)]).limit(limit)
    return [Score.from_mongo(d).model_dump() for d in await cur.to_list(limit)]


@api.get("/leaderboard")
async def leaderboard():
    return {"scores": await top_scores({}, 5)}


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
SAMPLE_ROWS = [("PRI", "DESIGN", 1204), ("RAJ", "SALES", 880), ("MEG", "HR", 655), ("TOM", "FINANCE", 412)]


def ps(size):
    return ImageFont.truetype(str(FONT_DIR / "PressStart2P.ttf"), size)


def vt(size):
    return ImageFont.truetype(str(FONT_DIR / "VT323.ttf"), size)


def shadow_text(d, xy, txt, font, fill, shadows):
    for off, col in reversed(shadows):
        d.text((xy[0] + off, xy[1] + off), txt, font=font, fill=col)
    d.text(xy, txt, font=font, fill=fill)


def render_og(rows, team_name: Optional[str], host: str) -> bytes:
    img = Image.new("RGB", (1200, 627), PAL["K"])
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, 1199, 626], outline=PAL["N"], width=8)
    y = 48
    for line in ["DAYS BEFORE AI", "TAKES YOUR JOB"]:
        shadow_text(d, (52, y), line, ps(24), PAL["Y"], [(3, PAL["R"]), (6, PAL["P"])])
        y += 34
    y += 26
    for line in ["WHO IN YOUR", "TEAM GOES", "FIRST?"]:
        d.text((52, y), line, font=ps(30), fill=PAL["W"])
        y += 44
    s = 7
    for ry, row in enumerate(BOSS):
        for rx, c in enumerate(row):
            if c != ".":
                d.rectangle([52 + rx * s, 450 + ry * s, 52 + rx * s + s - 1, 450 + ry * s + s - 1], fill=BOSS_COL[c])
    d.text((182, 510), "Insert your resume at", font=vt(28), fill=PAL["L"])
    d.text((182, 548), clip(host.upper(), 24), font=ps(14), fill=PAL["G"])
    x0, y0, x1, y1 = 600, 44, 1148, 583
    d.rectangle([x0, y0, x1, y1], outline=PAL["W"], width=4)
    d.text((x0 + 26, y0 + 24), "OFFICE HI-SCORES", font=ps(16), fill=PAL["B"])
    if team_name:
        d.text((x0 + 26, y0 + 50), clip(team_name, 26), font=vt(24), fill=PAL["L"])
    hy = y0 + 84
    for cx, lbl in [(0, "RANK"), (80, "NAME"), (160, "JOB")]:
        d.text((x0 + 26 + cx, hy), lbl, font=vt(24), fill=PAL["L"])
    d.text((x1 - 26 - d.textlength("DAYS", font=vt(24)), hy), "DAYS", font=vt(24), fill=PAL["L"])
    cols = [PAL["Y"], PAL["O"], PAL["M"], PAL["B"], PAL["W"]]
    ranks = ["1ST", "2ND", "3RD", "4TH", "5TH"]
    ry = hy + 36
    for i, (ini, job, days) in enumerate(rows[:5]):
        d.text((x0 + 26, ry), ranks[i], font=vt(34), fill=cols[i])
        d.text((x0 + 106, ry), ini, font=vt(34), fill=cols[i])
        d.text((x0 + 186, ry), clip(job, 16), font=vt(34), fill=cols[i])
        ds = str(days)
        d.text((x1 - 26 - d.textlength(ds, font=vt(34)), ry), ds, font=vt(34), fill=cols[i])
        ry += 40
    d.text((x0 + 26, y1 - 80), "Tag the colleague you think", font=vt(26), fill=PAL["W"])
    d.text((x0 + 26, y1 - 50), "goes first.", font=vt(26), fill=PAL["W"])
    d.text((x0 + 26 + d.textlength("goes first. ", font=vt(26)), y1 - 50), "2P mode unlocked.", font=vt(26), fill=PAL["Y"])
    buf = io.BytesIO()
    img.save(buf, format="PNG", optimize=True)
    return buf.getvalue()


def req_host(request: Request) -> str:
    return request.headers.get("x-forwarded-host") or request.url.netloc


@api.get("/og/default.png")
async def og_default(request: Request):
    return Response(render_og(SAMPLE_ROWS + [("YOU", "???", "????")], None, req_host(request)), media_type="image/png",
                    headers={"Cache-Control": "public, max-age=3600"})


@api.get("/og/team/{code}.png")
async def og_team(code: str, request: Request):
    t = await get_team_or_404(code)
    rows = [(s["initials"], s["job_title"], s["days"]) for s in await top_scores({"team_code": t.code}, 5)]
    rows = rows or [("YOU", "???", "????")]
    return Response(render_og(rows, t.name, req_host(request)), media_type="image/png", headers={"Cache-Control": "public, max-age=300"})


def share_html(target: str, image: str, title: str, desc: str) -> str:
    return f"""<!doctype html><html><head><meta charset="utf-8"><title>{title}</title>
<meta property="og:type" content="website"><meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}"><meta property="og:image" content="{image}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="627">
<meta property="og:url" content="{target}"><meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{image}"><meta http-equiv="refresh" content="0;url={target}">
</head><body style="background:#000;color:#FFEC27;font-family:monospace">
<a href="{target}" style="color:#FFEC27">INSERT RESUME TO START</a><script>location.replace({json.dumps(target)})</script></body></html>"""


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
app.add_middleware(CORSMiddleware, allow_credentials=True, allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
                   allow_methods=["*"], allow_headers=["*"])


@app.on_event("startup")
async def startup():
    await db.scores.create_index([("days", -1)])
    await db.scores.create_index("team_code")
    await db.teams.create_index("code", unique=True)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
