import re
import difflib

PROFESSION_ALIASES = {
    "video editor": ["video", "videos", "editing", "filmmaker", "videographer", "youtube", "motion graphics", "post-production", "content creator", "video editor"],
    "designer": ["design", "designer", "ux", "ui", "graphic", "illustrator", "art director", "creative director", "visual"],
    "marketer": ["marketing", "marketer", "growth", "seo", "campaign", "campaigns", "social media", "brand manager", "advertising", "cmo", "demand gen"],
    "writer": ["writer", "copywriter", "copywriting", "journalist", "author", "communications", "pr", "editorial", "content writer", "blog"],
    "software engineer": ["software", "developer", "engineer", "programmer", "frontend", "backend", "full stack", "full-stack", "devops", "coding", "cto", "web developer"],
    "customer support": ["support", "customer service", "customer success", "helpdesk", "help desk", "call centre", "call center", "service desk"],
    "sales": ["sales", "account executive", "sdr", "bdr", "business development", "account manager", "quota", "pipeline"],
    "finance": ["finance", "financial", "accountant", "accounting", "cfo", "fp&a", "controller", "bookkeeper", "bookkeeping", "audit", "auditor", "payroll", "treasury"],
    "hr": ["hr", "human resources", "recruiter", "recruiting", "recruitment", "talent", "people operations", "people partner"],
    "legal": ["lawyer", "legal", "attorney", "paralegal", "counsel", "solicitor", "compliance", "contracts"],
    "data analyst": ["data", "analyst", "analytics", "bi", "business intelligence", "data scientist", "sql", "dashboards", "reporting"],
    "photographer": ["photographer", "photography", "photo", "photos", "retoucher", "retouching"],
    "musician": ["music", "musician", "composer", "audio", "sound designer", "podcast", "voiceover", "voice-over", "music producer"],
    "translator": ["translator", "translation", "localization", "localisation", "interpreter", "subtitles"],
    "teacher": ["teacher", "teaching", "tutor", "lecturer", "professor", "instructional", "education", "trainer", "curriculum"],
    "project manager": ["project manager", "product manager", "program manager", "programme manager", "scrum", "operations", "office manager", "executive assistant", "administrator", "coordinator", "pmo"],
}


KIND_BY_NAME = {
    "Higgsfield": "clapper", "Pika": "clapper", "Kling": "clapper", "Synthesia": "clapper", "HeyGen": "clapper",
    "Runway": "snip", "CapCut": "snip", "OpusClip": "snip", "Descript": "bubble", "VEED": "bubble",
}
KIND_BY_PROFESSION = {
    "video editor": "snip", "content creator": "snip", "designer": "brush", "photographer": "brush",
    "software engineer": "brackets", "customer support": "headset", "musician": "headset", "hr": "headset",
    "sales": "chart", "finance": "chart", "data analyst": "chart", "project manager": "chart",
    "marketer": "chart", "writer": "bubble", "translator": "bubble", "legal": "bubble", "teacher": "bubble",
}
TOOL_KINDS = ("clapper", "snip", "bubble", "brush", "brackets", "headset", "chart")


def T(name, desc, profs, tasks, colour, site, logo_file="", kind=""):
    kind = kind or KIND_BY_NAME.get(name) or KIND_BY_PROFESSION.get(profs[0], "bubble")
    return {"name": name, "short_description": desc, "professions": profs, "tasks": tasks,
            "brand_colour": colour, "website": site, "logo_file": logo_file, "kind": kind}


AI_TOOLS = [
    T("Runway", "AI video generation and editing", ["video editor", "content creator"], ["generating b-roll", "removing backgrounds", "colour grading"], "#111111", "https://runwayml.com"),
    T("Higgsfield", "Cinematic AI video generation", ["video editor", "content creator"], ["camera moves", "short promo clips", "visual effects"], "#C8F03C", "https://higgsfield.ai"),
    T("Descript", "Edit video by editing text", ["video editor", "musician", "content creator"], ["cutting filler words", "podcast edits", "captions"], "#2B2BFF", "https://www.descript.com"),
    T("CapCut", "Fast AI video editing", ["video editor", "content creator", "marketer"], ["auto captions", "cutting b-roll", "social edits"], "#000000", "https://www.capcut.com"),
    T("Synthesia", "AI avatar videos", ["video editor", "teacher", "hr"], ["training videos", "talking-head videos", "voiceovers"], "#3D2BFF", "https://www.synthesia.io"),
    T("HeyGen", "AI avatars and video translation", ["video editor", "marketer", "translator"], ["spokesperson videos", "video dubbing", "lip-sync"], "#6C3CF5", "https://www.heygen.com"),
    T("Pika", "Playful AI video generation", ["video editor", "designer"], ["animating stills", "short clips", "effects"], "#1E1E1E", "https://pika.art"),
    T("OpusClip", "Turns long videos into shorts", ["video editor", "marketer"], ["clipping highlights", "reframing", "captions"], "#7B2CF5", "https://www.opus.pro"),
    T("VEED", "Online AI video editor", ["video editor", "marketer"], ["subtitles", "cleaning audio", "resizing videos"], "#BCE953", "https://www.veed.io"),
    T("Kling", "AI video generation", ["video editor", "designer"], ["text-to-video", "product shots", "motion tests"], "#18C29C", "https://klingai.com"),
    T("Midjourney", "AI image generation", ["designer", "photographer", "marketer"], ["concept art", "moodboards", "campaign visuals"], "#0B0B0E", "https://www.midjourney.com"),
    T("Canva Magic Studio", "AI design suite", ["designer", "marketer", "teacher"], ["social graphics", "presentations", "resizing designs"], "#00C4CC", "https://www.canva.com"),
    T("Adobe Firefly", "Generative AI for creatives", ["designer", "photographer"], ["image generation", "generative fill", "text effects"], "#E1251B", "https://firefly.adobe.com"),
    T("Figma AI", "AI inside Figma", ["designer", "software engineer"], ["first-draft layouts", "renaming layers", "prototype flows"], "#A259FF", "https://www.figma.com"),
    T("Uizard", "AI UI mockups", ["designer", "project manager"], ["wireframes", "mockups", "screenshot-to-design"], "#6B4EFF", "https://uizard.io"),
    T("Recraft", "AI vector and brand graphics", ["designer", "marketer"], ["icons", "vector illustrations", "brand assets"], "#1F1F1F", "https://www.recraft.ai"),
    T("Ideogram", "AI images with legible text", ["designer", "marketer"], ["posters", "logos drafts", "typography images"], "#0E0E10", "https://ideogram.ai"),
    T("Jasper", "AI marketing copy", ["marketer", "writer"], ["campaign copy", "blog drafts", "brand voice"], "#FA4028", "https://www.jasper.ai"),
    T("Copy.ai", "AI go-to-market workflows", ["marketer", "sales", "writer"], ["sales emails", "product descriptions", "ad copy"], "#6D28D9", "https://www.copy.ai"),
    T("HubSpot Breeze", "AI agents inside HubSpot", ["marketer", "sales", "customer support"], ["email campaigns", "lead scoring", "CRM updates"], "#FF7A59", "https://www.hubspot.com"),
    T("Surfer SEO", "AI SEO content optimisation", ["marketer", "writer"], ["SEO briefs", "keyword research", "content audits"], "#2E2BFF", "https://surferseo.com"),
    T("AdCreative.ai", "AI ad creatives", ["marketer", "designer"], ["ad banners", "A/B variants", "ad copy"], "#5E2BFF", "https://www.adcreative.ai"),
    T("Semrush Copilot", "AI SEO and competitor insights", ["marketer"], ["competitor research", "SEO reports", "keyword gaps"], "#FF642D", "https://www.semrush.com"),
    T("Ocoya", "AI social media scheduling", ["marketer"], ["social posts", "scheduling", "hashtags"], "#7C3AED", "https://www.ocoya.com"),
    T("ChatGPT", "General-purpose AI assistant", ["writer", "marketer", "teacher", "project manager", "data analyst"], ["first drafts", "summaries", "brainstorming"], "#10A37F", "https://chatgpt.com"),
    T("Claude", "AI assistant for writing and analysis", ["writer", "software engineer", "legal", "data analyst"], ["long documents", "editing drafts", "analysis memos"], "#D97757", "https://claude.ai"),
    T("Grammarly", "AI writing assistant", ["writer", "customer support", "hr"], ["proofreading", "tone fixes", "rewrites"], "#15C39A", "https://www.grammarly.com"),
    T("Notion AI", "AI in your workspace", ["writer", "project manager"], ["meeting notes", "docs drafts", "wiki answers"], "#191919", "https://www.notion.so"),
    T("Sudowrite", "AI for fiction writers", ["writer"], ["plot brainstorming", "scene drafts", "descriptions"], "#7A3FF2", "https://www.sudowrite.com"),
    T("Wordtune", "AI rewriting", ["writer", "sales"], ["rephrasing", "shortening text", "tone"], "#7C4DFF", "https://www.wordtune.com"),
    T("QuillBot", "AI paraphrasing", ["writer", "teacher", "translator"], ["paraphrasing", "summarising", "citations"], "#499557", "https://quillbot.com"),
    T("GitHub Copilot", "AI pair programmer", ["software engineer"], ["boilerplate code", "unit tests", "code reviews"], "#24292F", "https://github.com/features/copilot"),
    T("Cursor", "AI code editor", ["software engineer"], ["refactoring", "multi-file edits", "bug fixes"], "#0F0F0F", "https://cursor.com"),
    T("Claude Code", "Agentic coding in the terminal", ["software engineer"], ["feature branches", "debugging", "migrations"], "#D97757", "https://www.anthropic.com/claude-code"),
    T("Replit Agent", "Builds apps from prompts", ["software engineer", "project manager"], ["prototypes", "deploying apps", "CRUD screens"], "#F26207", "https://replit.com"),
    T("Devin", "Autonomous AI software engineer", ["software engineer"], ["ticket backlog", "pull requests", "upgrades"], "#1B1B3A", "https://devin.ai"),
    T("Emergent", "Builds full-stack apps from chat", ["software engineer", "project manager", "designer"], ["MVP builds", "internal tools", "landing pages"], "#111111", "https://emergent.sh"),
    T("Tabnine", "AI code completion", ["software engineer"], ["autocomplete", "docstrings", "code suggestions"], "#6B4CE6", "https://www.tabnine.com"),
    T("v0", "AI UI generation by Vercel", ["software engineer", "designer"], ["React components", "landing pages", "UI tweaks"], "#000000", "https://v0.dev"),
    T("Intercom Fin", "AI customer service agent", ["customer support"], ["answering tickets", "FAQ replies", "triage"], "#1F8DED", "https://www.intercom.com/fin"),
    T("Zendesk AI", "AI agents for support teams", ["customer support"], ["ticket routing", "macros", "first replies"], "#03363D", "https://www.zendesk.com"),
    T("Ada", "AI customer service automation", ["customer support"], ["chat support", "refund requests", "order tracking"], "#2D2D86", "https://www.ada.cx"),
    T("Sierra", "Conversational AI agents for brands", ["customer support", "sales"], ["customer chats", "account changes", "returns"], "#0C3B2E", "https://sierra.ai"),
    T("Decagon", "AI support agents", ["customer support"], ["ticket resolution", "escalation notes", "QA reviews"], "#1A1A1A", "https://decagon.ai"),
    T("Gong", "Revenue intelligence", ["sales"], ["call notes", "deal forecasts", "coaching tips"], "#8039DF", "https://www.gong.io"),
    T("Clay", "AI data enrichment for outbound", ["sales", "marketer"], ["lead research", "list building", "personalised openers"], "#FF5F45", "https://www.clay.com"),
    T("Apollo AI", "AI sales prospecting", ["sales"], ["prospect lists", "email sequences", "meeting booking"], "#F7D046", "https://www.apollo.io"),
    T("Lavender", "AI email coach for sales", ["sales"], ["cold emails", "email scoring", "follow-ups"], "#8E6CF0", "https://www.lavender.ai"),
    T("11x", "AI SDR agents", ["sales"], ["outbound prospecting", "cold calls", "qualification"], "#0D0D0D", "https://www.11x.ai"),
    T("Outreach", "AI sales execution", ["sales"], ["sequence writing", "deal updates", "call summaries"], "#5951FF", "https://www.outreach.io"),
    T("Intuit Assist", "AI in QuickBooks and TurboTax", ["finance"], ["bookkeeping", "invoices", "cash flow notes"], "#236CFF", "https://www.intuit.com"),
    T("Vic.ai", "Autonomous accounts payable", ["finance"], ["invoice coding", "approvals", "AP processing"], "#1E2A5A", "https://www.vic.ai"),
    T("Datarails", "AI FP&A platform", ["finance", "data analyst"], ["budget models", "variance reports", "board decks"], "#3A3AFF", "https://www.datarails.com"),
    T("Ramp Intelligence", "AI spend management", ["finance"], ["expense reviews", "receipt matching", "policy checks"], "#E4F222", "https://ramp.com"),
    T("Brex AI", "AI finance assistant", ["finance"], ["expense reports", "card reconciliation", "travel bookings"], "#F46A35", "https://www.brex.com"),
    T("Microsoft Copilot for Finance", "AI in Excel and Outlook for finance", ["finance", "data analyst"], ["reconciliations", "variance analysis", "collections emails"], "#0078D4", "https://www.microsoft.com/copilot"),
    T("Paradox", "Conversational AI recruiting", ["hr"], ["interview scheduling", "candidate screening", "offer follow-ups"], "#0E8A7E", "https://www.paradox.ai"),
    T("HireVue", "AI hiring assessments", ["hr"], ["video interviews", "assessments", "shortlists"], "#00A5DB", "https://www.hirevue.com"),
    T("Eightfold", "AI talent intelligence", ["hr"], ["candidate matching", "internal mobility", "skills mapping"], "#4B2AAD", "https://eightfold.ai"),
    T("Textio", "AI for job posts and feedback", ["hr", "writer"], ["job descriptions", "performance feedback", "bias checks"], "#2A7DE1", "https://textio.com"),
    T("Lattice AI", "AI for people management", ["hr", "project manager"], ["review summaries", "engagement insights", "goal drafts"], "#7451EB", "https://lattice.com"),
    T("Harvey", "AI for law firms", ["legal"], ["legal research", "memo drafts", "due diligence"], "#1A1A1A", "https://www.harvey.ai"),
    T("Spellbook", "AI contract drafting", ["legal"], ["contract drafts", "clause suggestions", "redlines"], "#5B3DF5", "https://www.spellbook.legal"),
    T("CoCounsel", "AI legal assistant by Thomson Reuters", ["legal"], ["document review", "deposition prep", "case research"], "#FF8000", "https://www.thomsonreuters.com"),
    T("Luminance", "AI contract review", ["legal"], ["contract review", "risk flags", "negotiation"], "#2C2C8C", "https://www.luminance.com"),
    T("Ironclad AI", "AI contract management", ["legal"], ["contract intake", "approvals", "obligation tracking"], "#0E6BFF", "https://ironcladapp.com"),
    T("Julius AI", "AI data analyst", ["data analyst", "finance"], ["charts", "spreadsheet analysis", "regressions"], "#6F3CE8", "https://julius.ai"),
    T("Hex Magic", "AI in data notebooks", ["data analyst", "software engineer"], ["SQL queries", "notebooks", "data apps"], "#F5A8C4", "https://hex.tech"),
    T("ThoughtSpot Sage", "Search-driven AI analytics", ["data analyst"], ["dashboard questions", "KPI answers", "insights"], "#1E3B8A", "https://www.thoughtspot.com"),
    T("Power BI Copilot", "AI in Power BI", ["data analyst", "finance"], ["DAX formulas", "report pages", "summaries"], "#F2C811", "https://powerbi.microsoft.com"),
    T("Akkio", "No-code AI predictions", ["data analyst", "marketer"], ["forecasts", "churn models", "lead scoring"], "#3BB3FF", "https://www.akkio.com"),
    T("Photoshop Generative Fill", "Generative editing in Photoshop", ["photographer", "designer"], ["object removal", "background extension", "composites"], "#31A8FF", "https://www.adobe.com/photoshop"),
    T("Lightroom AI", "AI masking and denoise", ["photographer"], ["masking skies", "denoising", "batch edits"], "#31A8FF", "https://www.adobe.com/lightroom"),
    T("Topaz Photo AI", "AI upscaling and sharpening", ["photographer"], ["upscaling", "sharpening", "noise removal"], "#2A9DF4", "https://www.topazlabs.com"),
    T("Imagen AI", "AI photo editing profiles", ["photographer"], ["culling", "colour correction", "wedding edits"], "#FF5C35", "https://imagen-ai.com"),
    T("Aftershoot", "AI culling and editing", ["photographer"], ["culling shoots", "picking keepers", "batch edits"], "#6C47FF", "https://aftershoot.com"),
    T("Suno", "AI song generation", ["musician"], ["writing jingles", "demo tracks", "lyrics"], "#111111", "https://suno.com"),
    T("Udio", "AI music creation", ["musician"], ["backing tracks", "song drafts", "remixes"], "#E6007E", "https://www.udio.com"),
    T("ElevenLabs", "AI voices and dubbing", ["musician", "video editor", "translator", "teacher"], ["voiceovers", "audiobooks", "dubbing"], "#000000", "https://elevenlabs.io"),
    T("AIVA", "AI soundtrack composer", ["musician", "video editor"], ["soundtracks", "ad music", "game scores"], "#1F3B57", "https://www.aiva.ai"),
    T("LANDR", "AI mastering", ["musician"], ["mastering", "mixing tips", "distribution"], "#0A0A0A", "https://www.landr.com"),
    T("DeepL", "AI translation", ["translator", "writer"], ["document translation", "email translation", "glossaries"], "#0F2B46", "https://www.deepl.com"),
    T("Google Translate", "Instant translation", ["translator", "teacher"], ["quick translations", "menus", "subtitles"], "#4285F4", "https://translate.google.com"),
    T("Smartling AI", "AI localisation platform", ["translator", "marketer"], ["localisation", "translation memory", "QA checks"], "#1C2E4A", "https://www.smartling.com"),
    T("Rask AI", "AI video localisation", ["translator", "video editor"], ["video dubbing", "subtitles", "voice cloning"], "#7A5CFA", "https://www.rask.ai"),
    T("Khanmigo", "AI tutor by Khan Academy", ["teacher"], ["tutoring", "lesson hooks", "practice questions"], "#14BF96", "https://www.khanmigo.ai"),
    T("MagicSchool", "AI tools for teachers", ["teacher"], ["lesson plans", "rubrics", "report comments"], "#6A3DE8", "https://www.magicschool.ai"),
    T("Brisk Teaching", "AI teaching assistant in Chrome", ["teacher"], ["feedback on essays", "quizzes", "levelled texts"], "#FF6B35", "https://www.briskteaching.com"),
    T("Quizlet AI", "AI study tools", ["teacher"], ["flashcards", "practice tests", "study guides"], "#4255FF", "https://quizlet.com"),
    T("Gradescope", "AI-assisted grading", ["teacher"], ["grading exams", "rubric marking", "feedback"], "#2E7D6B", "https://www.gradescope.com"),
    T("Microsoft 365 Copilot", "AI across Office apps", ["project manager", "finance", "hr"], ["status updates", "slide decks", "email triage"], "#0078D4", "https://www.microsoft.com/microsoft-365/copilot"),
    T("Otter.ai", "AI meeting notes", ["project manager", "sales", "teacher"], ["meeting notes", "action items", "transcripts"], "#3A6FF7", "https://otter.ai"),
    T("Fireflies.ai", "AI notetaker", ["project manager", "sales"], ["call recaps", "follow-up emails", "searchable transcripts"], "#E3165B", "https://fireflies.ai"),
    T("Motion", "AI calendar and tasks", ["project manager"], ["scheduling", "task planning", "deadline juggling"], "#5A47FF", "https://www.usemotion.com"),
    T("Reclaim.ai", "AI scheduling", ["project manager"], ["calendar blocking", "meeting moves", "focus time"], "#2D6BF0", "https://reclaim.ai"),
    T("Asana AI", "AI in Asana", ["project manager"], ["project plans", "status reports", "task triage"], "#F06A6A", "https://asana.com"),
    T("ClickUp Brain", "AI in ClickUp", ["project manager"], ["standup summaries", "task writing", "progress updates"], "#7B68EE", "https://clickup.com"),
    T("Gemini for Workspace", "AI in Gmail, Docs and Sheets", ["project manager", "writer", "data analyst"], ["email drafts", "doc summaries", "sheet formulas"], "#4285F4", "https://workspace.google.com"),
]


def _rx(word):
    return re.compile(r"(?<![a-z0-9])" + re.escape(word) + r"(?![a-z0-9])")


_ALIAS_RX = {p: [_rx(a) for a in aliases] for p, aliases in PROFESSION_ALIASES.items()}


_WORDS = sorted({w for a in sum(PROFESSION_ALIASES.values(), []) for w in a.split() if len(w) > 3})


def _fix_typos(low: str) -> str:
    out = []
    for w in re.findall(r"[a-z&+-]+", low):
        m = difflib.get_close_matches(w, _WORDS, n=1, cutoff=0.8) if len(w) > 3 else []
        out.append(m[0] if m else w)
    return " ".join(out)


def candidate_tools(text: str, limit: int = 12):
    low = text.lower()
    if len(low) <= 80:
        low = _fix_typos(low)
    hits = {p: sum(len(r.findall(low)) for r in rxs) for p, rxs in _ALIAS_RX.items()}
    scored = []
    for i, t in enumerate(AI_TOOLS):
        s = sum(hits.get(p, 0) for p in t["professions"])
        if s:
            scored.append((s, -i, t))
    scored.sort(key=lambda x: (x[0], x[1]), reverse=True)
    return [t for _, _, t in scored[:limit]]
