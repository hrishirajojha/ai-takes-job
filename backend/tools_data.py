import re
import difflib

PROFESSION_ALIASES = {
    "video editor": ["video", "videos", "editing", "filmmaker", "ugc", "creator", "influencer", "tiktok", "tiktoker", "youtuber", "streamer", "vlogger", "videographer", "youtube", "motion graphics", "post-production", "content creator", "video editor"],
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
    "musician": ["music", "musician", "singer", "vocalist", "songwriter", "rapper", "dj", "band", "composer", "audio", "sound designer", "podcast", "voiceover", "voice-over", "music producer"],
    "translator": ["translator", "translation", "localization", "localisation", "interpreter", "subtitles"],
    "teacher": ["teacher", "teaching", "tutor", "lecturer", "professor", "instructional", "education", "trainer", "curriculum"],
    "healthcare": ["doctor", "nurse", "nursing", "medical", "clinician", "physician", "gp", "radiologist", "pharmacist", "dentist", "therapist", "medical scribe", "healthcare", "surgeon", "paramedic"],
    "driver": ["driver", "trucker", "truck", "delivery", "courier", "taxi", "uber", "chauffeur", "logistics", "warehouse", "forklift", "dispatcher", "pilot"],
    "chef": ["chef", "cook", "kitchen", "barista", "line cook", "restaurant", "baker", "waiter", "waitress", "server", "bartender"],
    "real estate": ["realtor", "real estate", "estate agent", "property", "broker", "mortgage", "letting agent", "property manager"],
    "architect": ["architect", "architecture", "interior designer", "urban planner", "cad", "drafter", "draftsman", "civil engineer"],
    "retail": ["cashier", "retail", "store", "shop assistant", "sales associate", "merchandiser", "receptionist", "front desk", "concierge"],
    "manufacturing": ["factory", "assembly", "machinist", "manufacturing", "welder", "technician", "quality inspector", "qa inspector", "production line"],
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
    "healthcare": "headset", "driver": "chart", "chef": "snip", "real estate": "chart", "architect": "brush", "retail": "headset", "manufacturing": "brackets",
    "marketer": "chart", "writer": "bubble", "translator": "bubble", "legal": "bubble", "teacher": "bubble",
}
# Used when a job matches no profession, so every job still meets 3 replacements.
GENERIC_TOOLS = ("ChatGPT", "Gemini", "Microsoft 365 Copilot", "Claude", "Perplexity")
TOOL_KINDS = ("clapper", "snip", "bubble", "brush", "brackets", "headset", "chart")


def slug(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def T(name, desc, profs, tasks, colour, site, logo_file="", kind=""):
    logo_file = logo_file or f"{slug(name)}.png"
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

AI_TOOLS += [
    # Assistants and chat
    T("Perplexity", "AI answer engine with sources", ["writer", "data analyst", "marketer"], ["desk research", "fact checking", "competitor research"], "#20808D", "https://www.perplexity.ai"),
    T("Gemini", "Google's AI assistant", ["writer", "project manager", "teacher"], ["first drafts", "summaries", "research notes"], "#4285F4", "https://gemini.google.com"),
    T("Microsoft Copilot", "Microsoft's AI assistant", ["project manager", "writer", "finance"], ["email drafts", "meeting recaps", "spreadsheet formulas"], "#0078D4", "https://copilot.microsoft.com"),
    T("Grok", "xAI's assistant", ["writer", "marketer"], ["hot takes", "trend summaries", "social posts"], "#000000", "https://grok.com"),
    T("DeepSeek", "Open-weight AI assistant", ["software engineer", "data analyst"], ["code snippets", "maths homework", "analysis"], "#4D6BFE", "https://www.deepseek.com"),
    T("Le Chat", "Mistral's AI assistant", ["writer", "translator"], ["quick drafts", "translations", "summaries"], "#FA520F", "https://chat.mistral.ai"),
    T("Meta AI", "Meta's AI assistant", ["marketer", "writer"], ["captions", "image ideas", "quick answers"], "#0866FF", "https://www.meta.ai"),
    # Images and design
    T("Leonardo.Ai", "AI image and asset generation", ["designer", "marketer"], ["game assets", "product renders", "concept art"], "#7B61FF", "https://leonardo.ai"),
    T("Stable Diffusion", "Stability AI image models", ["designer", "photographer"], ["image generation", "inpainting", "style transfer"], "#8B5CF6", "https://stability.ai"),
    T("Krea", "Real-time AI image generation", ["designer"], ["live sketches", "upscaling", "style exploration"], "#111111", "https://www.krea.ai"),
    T("Freepik AI", "AI image suite", ["designer", "marketer"], ["stock visuals", "mockups", "icon sets"], "#1273EB", "https://www.freepik.com"),
    T("Looka", "AI logo and brand maker", ["designer", "marketer"], ["logo drafts", "brand kits", "business cards"], "#5340FF", "https://looka.com"),
    T("Framer AI", "AI website builder", ["designer", "software engineer", "marketer"], ["landing pages", "site layouts", "web copy"], "#0055FF", "https://www.framer.com"),
    T("Gamma", "AI presentations and docs", ["project manager", "marketer", "teacher"], ["slide decks", "pitch decks", "one-pagers"], "#7A33FF", "https://gamma.app"),
    T("Beautiful.ai", "Smart slide design", ["project manager", "sales"], ["slide layouts", "sales decks", "board updates"], "#FF4F00", "https://www.beautiful.ai"),
    T("Photoroom", "AI product photos", ["photographer", "marketer", "retail"], ["background removal", "product shots", "listing photos"], "#6C5CE7", "https://www.photoroom.com"),
    T("remove.bg", "Instant background removal", ["photographer", "designer"], ["cutting out", "background removal", "headshots"], "#55B9F3", "https://www.remove.bg"),
    T("Luminar Neo", "AI photo editor", ["photographer"], ["sky replacement", "portrait retouching", "photo enhancement"], "#2D6BFF", "https://skylum.com"),
    T("Picsart", "AI photo and video editor", ["photographer", "designer", "marketer"], ["photo edits", "stickers", "social visuals"], "#C209C1", "https://picsart.com"),
    # Video and voice
    T("Luma Dream Machine", "AI video generation", ["video editor", "designer"], ["text-to-video", "camera moves", "product shots"], "#111111", "https://lumalabs.ai", kind="clapper"),
    T("Veo", "Google's AI video model", ["video editor", "marketer"], ["ad clips", "b-roll", "video concepts"], "#4285F4", "https://deepmind.google/models/veo", kind="clapper"),
    T("InVideo AI", "Prompt-to-video maker", ["video editor", "marketer"], ["explainer videos", "social ads", "stock footage"], "#5F2EEA", "https://invideo.io", kind="clapper"),
    T("Pictory", "Turns text into video", ["video editor", "marketer", "teacher"], ["blog-to-video", "highlight reels", "captions"], "#1A73E8", "https://pictory.ai"),
    T("Colossyan", "AI training videos", ["teacher", "hr"], ["training modules", "onboarding videos", "quizzes"], "#7C3AED", "https://www.colossyan.com"),
    T("D-ID", "Talking avatar videos", ["video editor", "marketer"], ["talking photos", "avatar videos", "presenters"], "#6A5AE0", "https://www.d-id.com", kind="clapper"),
    T("Riverside", "AI recording studio", ["musician", "video editor"], ["podcast recording", "transcripts", "clip making"], "#7A5CFA", "https://riverside.fm"),
    T("Murf AI", "AI voiceovers", ["musician", "video editor", "teacher"], ["voiceovers", "narration", "e-learning audio"], "#5A3FFF", "https://murf.ai"),
    T("Speechify", "Text to speech reader", ["teacher", "writer"], ["audiobooks", "narration", "reading aloud"], "#2F43FA", "https://speechify.com"),
    T("WellSaid", "Studio AI voices", ["musician", "teacher"], ["corporate narration", "ad reads", "voiceovers"], "#0B1F3A", "https://wellsaidlabs.com"),
    T("Podcastle", "AI podcast studio", ["musician"], ["audio cleanup", "podcast edits", "voice cloning"], "#4C2BD3", "https://podcastle.ai"),
    T("Soundraw", "AI royalty-free music", ["musician", "video editor"], ["background music", "jingles", "track variations"], "#111111", "https://soundraw.io"),
    T("Mubert", "Generative music", ["musician"], ["ambient tracks", "stream music", "loops"], "#FF3D3D", "https://mubert.com"),
    # Writing and marketing
    T("Writesonic", "AI writing and SEO", ["writer", "marketer"], ["blog posts", "ad copy", "SEO articles"], "#5B3FE4", "https://writesonic.com"),
    T("Writer", "Enterprise AI writing", ["writer", "marketer"], ["brand copy", "style checks", "product descriptions"], "#3F3FFF", "https://writer.com"),
    T("Rytr", "Budget AI writer", ["writer", "marketer"], ["short copy", "emails", "product blurbs"], "#FF5A5F", "https://rytr.me"),
    T("Anyword", "Performance copywriting", ["marketer", "writer"], ["ad variations", "headline testing", "landing copy"], "#2A2A72", "https://anyword.com"),
    T("Hootsuite OwlyWriter", "AI social posts", ["marketer"], ["social captions", "post scheduling", "content calendars"], "#143059", "https://www.hootsuite.com"),
    T("Albert.ai", "Autonomous ad campaigns", ["marketer"], ["media buying", "bid tuning", "campaign tests"], "#00B2A9", "https://albert.ai"),
    T("Persado", "AI marketing language", ["marketer", "writer"], ["email subject lines", "offer messaging", "push copy"], "#2D2DFF", "https://www.persado.com"),
    # Coding
    T("Lovable", "Build apps by chatting", ["software engineer", "designer"], ["MVP builds", "landing pages", "CRUD apps"], "#FF4D8D", "https://lovable.dev", kind="brackets"),
    T("Bolt.new", "AI full-stack builder", ["software engineer"], ["prototypes", "web apps", "boilerplate"], "#1389FD", "https://bolt.new", kind="brackets"),
    T("Windsurf", "Agentic code editor", ["software engineer"], ["refactors", "bug fixes", "boilerplate"], "#0B9E8E", "https://windsurf.com", kind="brackets"),
    T("Amazon Q Developer", "AWS coding assistant", ["software engineer"], ["cloud configs", "code reviews", "unit tests"], "#FF9900", "https://aws.amazon.com/q/developer", kind="brackets"),
    T("JetBrains AI", "AI in JetBrains IDEs", ["software engineer"], ["code completion", "commit messages", "tests"], "#FF318C", "https://www.jetbrains.com/ai", kind="brackets"),
    T("Sourcegraph Amp", "Agentic coding tool", ["software engineer"], ["codebase search", "migrations", "refactors"], "#FF5543", "https://ampcode.com", kind="brackets"),
    T("OpenAI Codex", "Cloud coding agent", ["software engineer"], ["pull requests", "bug fixes", "feature tickets"], "#10A37F", "https://openai.com/codex", kind="brackets"),
    T("Zapier AI", "AI workflow automation", ["project manager", "marketer", "sales"], ["data entry", "app integrations", "follow-ups"], "#FF4F00", "https://zapier.com"),
    T("n8n", "Workflow automation with AI", ["software engineer", "project manager"], ["integrations", "ops workflows", "data syncs"], "#EA4B71", "https://n8n.io"),
    # Support and sales
    T("Salesforce Agentforce", "AI agents for CRM", ["sales", "customer support"], ["lead follow-ups", "case triage", "CRM updates"], "#00A1E0", "https://www.salesforce.com"),
    T("Freshdesk Freddy", "AI for help desks", ["customer support"], ["ticket replies", "ticket routing", "FAQ answers"], "#1C9C6E", "https://www.freshworks.com"),
    T("Tidio Lyro", "AI support chatbot", ["customer support", "retail"], ["live chat", "order questions", "FAQ answers"], "#0566FF", "https://www.tidio.com"),
    T("Forethought", "Generative AI for support", ["customer support"], ["ticket triage", "agent assists", "self-service answers"], "#5B2EFF", "https://forethought.ai"),
    T("Salesloft", "AI sales engagement", ["sales"], ["cadences", "deal updates", "email sequences"], "#043D4C", "https://www.salesloft.com"),
    T("Regie.ai", "AI prospecting agents", ["sales"], ["cold emails", "call scripts", "prospect lists"], "#6633FF", "https://www.regie.ai"),
    T("Seamless.AI", "AI lead finder", ["sales"], ["lead lists", "contact data", "prospect research"], "#1E73E8", "https://seamless.ai"),
    # Finance, HR, legal
    T("Booke AI", "AI bookkeeping", ["finance"], ["bank reconciliation", "transaction coding", "month-end close"], "#3B5BDB", "https://booke.ai"),
    T("Docyt", "AI accounting automation", ["finance"], ["receipt matching", "bookkeeping", "expense reports"], "#2F80ED", "https://docyt.com"),
    T("Workday AI", "AI across HR and finance", ["hr", "finance"], ["job descriptions", "payroll checks", "headcount plans"], "#0875E1", "https://www.workday.com"),
    T("Manatal", "AI recruitment software", ["hr"], ["CV screening", "candidate matching", "job posts"], "#2F5BEA", "https://www.manatal.com"),
    T("Fountain", "High-volume hiring AI", ["hr", "retail"], ["shift hiring", "interview scheduling", "candidate screening"], "#00C2A8", "https://www.fountain.com"),
    T("Lexis+ AI", "Legal research AI", ["legal"], ["case research", "legal memos", "citations"], "#ED1C24", "https://www.lexisnexis.com"),
    T("Robin AI", "AI contract review", ["legal"], ["contract review", "redlines", "clause search"], "#1A1A2E", "https://www.robinai.com"),
    # Data
    T("Tableau Pulse", "AI insights in Tableau", ["data analyst"], ["metric summaries", "dashboard insights", "anomaly alerts"], "#E97627", "https://www.tableau.com"),
    T("Databricks Assistant", "AI for data and SQL", ["data analyst", "software engineer"], ["SQL queries", "notebook code", "data cleanup"], "#FF3621", "https://www.databricks.com"),
    T("Snowflake Cortex", "AI inside Snowflake", ["data analyst"], ["text-to-SQL", "data summaries", "classification"], "#29B5E8", "https://www.snowflake.com"),
    # Education and productivity
    T("Duolingo Max", "AI language tutor", ["teacher", "translator"], ["language drills", "conversation practice", "grammar explanations"], "#58CC02", "https://www.duolingo.com"),
    T("Coursera Coach", "AI learning assistant", ["teacher"], ["course tutoring", "quiz feedback", "study plans"], "#0056D2", "https://www.coursera.org"),
    T("Fathom", "AI meeting notes", ["project manager", "sales"], ["meeting notes", "action items", "call summaries"], "#7A5AF8", "https://fathom.video"),
    T("Superhuman AI", "AI email client", ["project manager", "sales"], ["email triage", "reply drafts", "follow-ups"], "#5E5CE6", "https://superhuman.com"),
    T("Granola", "AI notepad for meetings", ["project manager"], ["meeting notes", "follow-up emails", "summaries"], "#2F6B3B", "https://www.granola.ai"),
    # Healthcare
    T("Nuance DAX Copilot", "Ambient clinical notes", ["healthcare"], ["clinical notes", "visit summaries", "referral letters"], "#0078D4", "https://www.nuance.com"),
    T("Abridge", "AI medical scribe", ["healthcare"], ["patient notes", "visit summaries", "billing codes"], "#1B4DFF", "https://www.abridge.com"),
    T("Suki", "AI voice assistant for clinicians", ["healthcare"], ["chart notes", "order entry", "documentation"], "#FF6B35", "https://www.suki.ai"),
    T("Aidoc", "AI radiology triage", ["healthcare"], ["scan triage", "flagging findings", "worklist sorting"], "#00A3E0", "https://www.aidoc.com"),
    T("Hippocratic AI", "AI healthcare agents", ["healthcare"], ["patient check-ins", "discharge calls", "appointment reminders"], "#3D5AFE", "https://www.hippocraticai.com"),
    # Driving and logistics
    T("Waymo", "Self-driving rides", ["driver"], ["city driving", "airport runs", "night shifts"], "#00E0B8", "https://waymo.com"),
    T("Aurora", "Self-driving trucks", ["driver"], ["long-haul trucking", "highway freight", "night routes"], "#6E3CF0", "https://aurora.tech"),
    T("Starship", "Delivery robots", ["driver", "retail"], ["food deliveries", "parcel drops", "campus runs"], "#FF7A00", "https://www.starship.xyz"),
    T("Zipline", "Drone delivery", ["driver", "healthcare"], ["parcel deliveries", "medical drops", "last-mile runs"], "#111111", "https://www.zipline.com"),
    T("Locus Robotics", "Warehouse picking robots", ["driver", "manufacturing"], ["order picking", "warehouse runs", "inventory moves"], "#E3192D", "https://locusrobotics.com"),
    # Food, retail, property, building, factory
    T("Miso Robotics", "Kitchen robots like Flippy", ["chef"], ["frying", "burger flipping", "prep work"], "#F15A24", "https://misorobotics.com"),
    T("Presto Voice", "AI drive-thru ordering", ["chef", "retail"], ["order taking", "upselling", "drive-thru shifts"], "#E5002B", "https://presto.com"),
    T("Toast IQ", "AI for restaurants", ["chef", "retail"], ["menu pricing", "shift planning", "inventory counts"], "#FF4C00", "https://pos.toasttab.com"),
    T("Amazon Just Walk Out", "Checkout-free stores", ["retail"], ["checkout", "scanning items", "queue management"], "#FF9900", "https://justwalkout.com"),
    T("Simbe Tally", "Shelf-scanning store robot", ["retail"], ["shelf audits", "price checks", "restock alerts"], "#00A6A6", "https://www.simbe.ai"),
    T("Zillow AI", "AI home search and estimates", ["real estate"], ["home valuations", "listing search", "buyer matching"], "#006AFF", "https://www.zillow.com"),
    T("Restb.ai", "AI listing photos and descriptions", ["real estate"], ["listing descriptions", "photo tagging", "property details"], "#00B67A", "https://restb.ai"),
    T("EliseAI", "AI leasing assistant", ["real estate"], ["tenant replies", "tour booking", "maintenance requests"], "#5B2EFF", "https://eliseai.com"),
    T("Autodesk Forma", "AI site planning", ["architect"], ["massing studies", "site analysis", "daylight checks"], "#0696D7", "https://www.autodesk.com"),
    T("Maket", "AI floor plans", ["architect", "real estate"], ["floor plans", "layout options", "zoning checks"], "#FF5F1F", "https://www.maket.ai"),
    T("Interior AI", "AI room redesigns", ["architect", "designer", "real estate"], ["room concepts", "virtual staging", "style boards"], "#111111", "https://interiorai.com"),
    T("Figure", "Humanoid robots", ["manufacturing", "driver"], ["assembly line", "parts moving", "box lifting"], "#111111", "https://www.figure.ai"),
    T("Agility Digit", "Humanoid warehouse robot", ["manufacturing", "driver"], ["tote moving", "warehouse shifts", "unloading trucks"], "#F7B500", "https://agilityrobotics.com"),
    T("Landing AI", "Visual inspection AI", ["manufacturing"], ["defect spotting", "quality checks", "line inspection"], "#7B2FF7", "https://landing.ai"),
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
    if not scored:
        return [t for t in AI_TOOLS if t["name"] in GENERIC_TOOLS][:limit]
    return [t for _, _, t in scored[:limit]]
