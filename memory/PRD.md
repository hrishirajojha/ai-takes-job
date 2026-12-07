# Days Before AI Takes Your Job — PRD

## Original problem statement
Funny, mobile-first 1980s-arcade web app. Users upload a resume PDF (or paste text). An AI "boss" (Claude Opus 5.5) scans it and shows a GAME OVER screen ("CONTINUE? N DAYS" until AI takes their job), roasts the JOB (never the person), and gives real, useful power-ups. Flow: Title → Scanning → Boss fight/GAME OVER reveal → Power-ups → Share + team challenge. Deterministic days formula, team leaderboards via ?team=CODE, client-side PNG share cards (1080×1350, 1200×627), OG tags, 8-bit sounds (off by default), reduced-motion support, privacy (resume never stored).

## User choices
- LLM: Claude Opus 5.5 (Emergent LLM key)
- LONGEST SURVIVORS: real global plays, padded with sample rows until 5 real players exist

## Architecture
- Backend FastAPI (`/app/backend/server.py`): /api/analyze (pypdf in-memory → Claude JSON → sanitize/word-limit → days formula → store initials/job/days/team/timestamp only), /api/leaderboard, /api/teams (create/get/join), /api/og/default.png + /api/og/team/{code}.png (Pillow, pixel fonts), /api/share + /api/share/team/{code} (OG HTML + redirect)
- Frontend React (`/app/frontend/src/components/game/*`): phase state machine in App.js; inline-SVG pixel sprites; WebAudio sfx; html-to-image share cards; shadcn Dialog/Sheet

## Implemented
- 2026-06: MVP — all 5 screens, coins animation, slot-machine number + shake, team challenge, share cards, OG images, easter egg (SYSTEM OVERLOAD via 5 taps on CREDIT or Konami code; unreachable by formula since min days = 60)
- 2026-06: Stage 5 redesign — Step A power-up flip cards (chip/book/wrench icons, carousel on mobile, icon flies into sprite, heart fills, level-up sound, "+1 SKILL"), 1UP banner, "AI CAN'T EAT" heart strip; Step B share preview + "SHARE MY GAME OVER" bottom sheet; leaderboard moved to HUD HI-SCORES dialog; speaker icon sound toggle in HUD; AI output word limits; fallback padding for short LLM lists; fixed sanitize crash

- 2026-06: Quick Play mode (job title only, AI-cleaned title, is_real_job check, "THAT'S NOT A JOB" screen, QUICK PLAY tag, "Full Scan" upsell), two-mode title screen (Quick Play default on mobile), LinkedIn PDF helper popover, arcade 3-letter initials entry (used in HUD/cards/leaderboard), mode stored on scores, boss victory dance + laugh; fixed initials re-tap typing bug

- 2026-06: Collectible power-up cards (RARE/EPIC/LEGENDARY by AI days_bonus 60-400, 96px glowing icons, +N DAYS stat, EQUIPPED stamp, HUD count-up, MAX LEVEL banner, levelled-up share card), 1UP banner heart icon + "+∞ DAYS"; fixed reduced-motion CSS, card back overflow, stamp overlap

## Backlog
- P1: Use configured public URL instead of x-forwarded-host for OG/share; html-escape team names in share HTML
- P1: Reveal "SKILLS AI CAN'T EAT" panel has empty space; speech-bubble tail placement
- P2: Allow equipping a second card while an icon is still flying; comma in HUD counter; download filename/leaderboard use levelled total?
- P2: Keep Quick Play text after BACK from initials; mode picker reacts to resize/rotation
- P2: Max-2-bordered-boxes / ~40-word cleanup on other screens; per-user OG card for individual shares

## 2026-06 — Low-poly 3D restyle + "Your Replacements" + conversational landing
- Whole app restyled as cozy low-poly three.js (r128 CDN) desk scene; Fredoka/Nunito fonts
- Landing: scene is the UI (robot captions, job-title reply bubble, resume drop on desk, monitor leaderboard zoom)
- Your Replacements: curated ~95 real AI tools in backend/tools_data.py (no admin page; update via chat); LLM picks up to 3 from candidates only; per-tool days; main tool = fewest days; tokens, chest badge, share cards, disclaimer
- Logos: served from /api/logos/{file} (backend/logos); none added yet -> name-on-coin fallback
- Typo-tolerant tool matching for Quick Play; mobile wordmark; robot no longer blocks monitor
- Tested: iteration_4 (backend 11/11, frontend flows pass)
## Backlog
- Tighten broad profession aliases; mobile monitor framing; share-step caption overlap; small coin name wrapping; drop hint position; live nameplate while typing; leaderboard cleanup of test scores; actual tool logo files

## 2026-06 — Power-ups screen redesign
- Cards: rarity pill (+Equipped), 48px icon, 24px title-case skill name always visible; before equip +days/Tap to equip; after equip +days ✓, why (≤12 words), This week (≤14 words); equal heights, no flip
- Bottom sheet (≤45% desktop / ≤55% mobile, scrollable, sticky CTA on mobile) with compact chips + Build with AI; camera reframed; small caption (22px, 560px max)
- 3D items (chip/book/wrench) thrown by robot with rarity glow + short-name labels; card hover pulses item; tap item equips; fly-in sparkle burst, worker bounce, then orbit worker; reduced motion fade + badge; 1.2s equip fallback
- Tested: iteration_5 (all pass; design notes remain)

## 2026-06 — Prototype port, Nasalization font, replacements line-up
- Scene ported 1:1 from user prototype (proto2 in /app/memory/ref): beanie video editor, lilac robot, sky/city, bokeh, lamp, post-processing (Bokeh, Bloom, Vignette, Gamma), slow-device fallback, portrait framing
- <DeskScene script tools days phase/> + ScenePlayer (captions, tags, Next/Skip, auto-advance); data-driven reveal script; endcard result (Get power-ups / Scan my resume / Watch again)
- Tool critters by kind (clapper, snip, bubble, brush, brackets, headset, chart); kind in tools_data; similar colours hue-shifted on body only
- task_it_eats = short noun phrase (prompt + noun_task sanitiser); line 5 < 80 chars
- Two-line tool labels (max 200px) with collision push-down + edge clamp; caption moves to bottom in tools shot; critters kept 24px below top bar
- Fonts (2026-06): Audiowide (display: wordmark, buttons, HUD, rarity, speaker names, days numbers, badges, share headlines) + Exo 2 (text). Google Fonts in frontend; backend OG uses backend/fonts/Audiowide-Regular.ttf + Exo2-var.ttf. Fredoka/Nunito/Nasalization removed
## Backlog
- Slow devices: critters lag behind caption timing; Skip before landing leaves main critter floating
- Result card hides main critter on desktop; runner-ups cut at top in wide shot

## 2026-06 — One-screen power-ups
- Power-ups step = 100dvh, no scroll: HUD → scene area (camera fits via desk.setFrameRect + view offset) → compact cards (≤150px, icon+name, +days, one "This week" line) → pinned 64px Build with AI banner
- Why text in hover/tap popover; AI can't eat skills as floating pills by worker (row above sheet on mobile)
- Mobile carousel with dots; short screens hide This week + 18px caption
- Backend: skill ≤4 words, first_step ≤9, human_skills ≤3
- Tested iteration_7 (all pass)

## 2026-06 — Phone-first pass + bug fixes
- Every screen 100dvh/no scroll, safe areas, 48px targets, landscape split (scene left 55%, panels right 45% via .lp-* classes + camera view offset)
- Native share (navigator.share PNG; story 1080x1920 default on phones) + Download image fallback; 3 cards downloaded
- Hi-scores full-screen sheet, true top 5 + separate #rank row; POST /api/scores/{id}/boost saves boosted days (clamped base..base+sum bonuses); analyze returns rank
- Share-card hearts = equipped count; no preview URL on cards; wordmark "DAYS BEFORE AI TAKES YOUR JOB"
- Initials autofocus/backspace/enter; test scores (TST/ZOU/YOU) removed from DB
- Tested iteration_8, iteration_9
## Backlog
- Floating power-up item labels can sit behind caption; robot covers part of monitor leaderboard on desktop landing
- Power-up cards stacked vertically on phones (user mention) vs current carousel — confirm

## 2026-06 — Voice-over + pending items
- OpenAI TTS (tts-1, Emergent key): /api/voice/batch + /api/voice/{key}.mp3, disk cache backend/voice_cache (exact text); voices you=ash, bot=sage 0.92 (+ring-mod), tools=fable 0.88 pitched 1.2/1.32/1.26
- Captions last max(audio+0.5s, fixed dur); Next stops audio; mouths from AnalyserNode; SFX ducked 40%; thud on landing; sound off by default, session memory, ?sound=on; prefetch only when sound on
- Share card main critter = real 3D render (desk.critterShot); power-up cards stacked on phones/landscape
- Tested iteration_10
## Backlog
- critterShot hides desk props + tighter framing; landscape 844x390 banner clipped ~11px; robot still covers part of monitor leaderboard; rate-limit /api/voice/batch

## 2026-06 update (result card, voices, logos, tools)
- Result card redesign (2-col desktop, stacked phones, fits landscape & short desktop), acronym-aware job titles (tc / title_case).
- Worker voice: gpt-4o-mini-tts "ash" with conversational style instructions, no effects; robot keeps filter, critters pitch. Worker lines rewritten conversationally, 200ms pre-pause. Voice cache cleared & regenerated. New uncached clips limited to 40/IP/hour.
- Logos: backend/scripts/fetch_logos.py fetched each tool's icon from its own site, rasterised to 512x512 PNG in backend/static/logos (192/192). Badge drawing via drawBadge/loadLogo (onload + fallback + console warning). Logos shown in floating labels, result headline, share headline. Temporary /debug/logos page (REMOVE BEFORE LAUNCH) + /api/debug/logos.
- Tool list expanded 98 -> 192 incl. new professions: healthcare, driver/logistics, chef, real estate, architect, retail, manufacturing.
## Backlog
- Remove /debug/logos before launch; rate limiter uses first X-Forwarded-For entry (spoofable); DevOps/iOS casing; critters overlapping caption in tools shot at short heights; some low-res icons (Toast IQ).

## 2026-11-26 — Lights-off opening
- Replaced Clock In modal with in-scene dark office intro: sleeping worker + Z z z, hidden robot, neon title sign in window, glowing lamp pull-chain + hint (bottom-centre on phones). Tap anywhere / Enter / Space wakes: lamp click + flicker, lights fade up 0.5s, music starts, worker jolts, robot pops up with boop, "Morning. I'm the new hire." exchange, input slides up. Same-session skip; reduced-motion fades only.
- Fixed music mode: reveal no longer flips back to lofi mid-reveal; result/share use calm, power-ups use power.
- Open: lamp chain partly hidden behind sleeping worker on desktop; HUD wordmark duplicates neon sign on desktop; remaining iteration-14 findings.

## 2026-11-26 — Resilient scan pipeline
- Root cause in logs: earlier 502s came from an `UnboundLocalError` in the analyze step, which has since been fixed. The frontend also wrapped every post-processing step in the same try block, so any client-side error showed the error screen.
- The analyze step now uses a 25s LLM timeout with 1 retry, and retries once if the JSON fails to parse. Error codes (LLM_TIMEOUT, LLM_ERROR, JSON_PARSE, SANITIZE, TOOL_MATCH, DB_SAVE) appear in the backend log and the console. Tool matching, the database save, voice and team lookups are now optional and fail silently.
- On the error screen, "Try again" re-runs only analyze. Initials are never saved as YOU: friendly random initials are used, existing rows were migrated, and "(you)" is shown via localStorage `dbai-mine`.
- The neon sign now sits at the top centre. The desktop HUD wordmark is hidden on the title screen, and the sign is hidden on lit portrait phones.
- Title case now handles Unicode (Café Owner).

## 2026-11-26 — Unemployed mode, favicon, security hardening
- Unemployed mode: multilingual regex detects titles such as unemployed, jobless, between jobs, open to work, desempleado, arbeitslos, chômeur and 失业 (for resumes, only the first 1200 characters are checked). These skip the roast LLM. The result shows ∞ / "AI can't take your job." with a custom reveal: the critters pop up, shrug and hop away.
- Unemployed power-ups: job-search skills, tailored by a small LLM call for Full Scan and generic for Quick Play, each showing "+1 Hireability ★". A HUD level bar goes Lv1–4 (Lurking on LinkedIn → Interview-ready). The Build with AI banner is highlighted and shows "MAX LEVEL: Builder".
- Unemployed share card and leaderboard: the card reads "AI CAN'T TAKE MY JOB ∞ (I don't have one.)" with "Hireability: Lv X". These results are not saved to the leaderboard.
- Favicon: robot face (svg, png, ico and apple-touch icon).
- Typed job titles are kept exactly as entered; only acronyms are fixed (fix_acronyms). tc() keeps the casing unless the title is all caps.
- The desktop wordmark is hidden whenever the neon sign is on screen (projected visibility check). Outside the landing screen the neon is dimmed to 30%.
- Retry scans use rotating witty lines (5 of them, never the same twice in a row).
- Scan rate limit: 5/min and 30/day per IP (SCAN_LIMIT_MINUTE/DAY). The IP comes from cf-connecting-ip, otherwise XFF minus TRUSTED_PROXY_HOPS=2, so spoofed XFF no longer bypasses it.
- Share HTML: escapes its values and validates the host. /api/debug/logos and the DebugLogos page were removed. Request bodies use extra=forbid. /api/leaderboard exposes only public fields.
- Fixed a music scheduler catch-up loop that could freeze the page.
- Layout: the HUD fits at 360 and 390 wide and in landscape (header padding in lp, shorter labels). Long reveal titles are truncated. ordinal() now gives 21st/22nd/23rd.
- Scanned (image-only) PDFs get a polite message. The 8MB limit gets a toast, and the server returns 413 with a friendly message.
- Test data cleaned up. Fixtures are in /app/test_fixtures.
- Open items: the share caption overlaps the panel in landscape; the share Back icon is tiny in landscape; scan timing for unemployed is long-ish in headless runs; unverified whether production has the same proxy hop count (cf-connecting-ip is used first).

## 2026-11-27 — Voice sync, initials removal, critter days, power-ups redesign, typography
- Voice: each line gets its own pooled audio element and preloads the next 2. The caption shows once, when audio starts (karaoke) or after 700ms (full text, no karaoke). Only lines ending in "—" may be cut. Overlong AI lines get rewritten, never truncated (shorten_spoken). TTS text is cleaned; numbers are spoken as words and ∞ as "forever". The window.__dbaiVoiceLog audit log is in memory only.
- Initials removed everywhere: the picker screen, the DB field ($unset on startup), HUD, share cards and boards. Boards show rank · job · days, plus "(you)" on own rows (localStorage dbai-mine).
- Critters: every intro line says its own days. The main critter says "[Tool]. N days. Then… bye!" (withDays guard + DAYS_MISSING log).
- Power-ups: visual tiles with a 64px glowing icon, a name of 3 words or fewer and a "+N" clock chip; rarity shown only by colour. The header is hearts + ⓘ + scan icon + SHARE. The robot speaks the "This week" tip. The Emergent CTA is a slim 48px pill; the panel is at most 34dvh. 3D item labels show only on hover.
- Typography: public/fonts/fonts.css adds Robot World (headings, uppercase), Computer Robot (bot/critter captions, scan log, monitor rows) and Creativo (worker captions/tags, with humanSafe swapping … – — ∞). Exo 2 is used for small text, digits on small pills and the 2× button. Canvas textures redraw after document.fonts.ready.

## 2026-11-27 — Emergent logo + UTM
- EMERGENT_URL (https://app.emergent.sh/?utm_source=viral_build&utm_medium=organic_viral_build) and EMERGENT_LOGO (public asset URL, CORS *) live in lib/api.js.
- The power-up pill shows the logo on a white 8px-radius square (24px on phones, 28px on desktop) in place of the 1UP heart. The share cards show the logo next to "Built on Emergent".

## 2026-11-27
- Belgiano Serif is the body font for all non-heading, non-dialogue text. It loads from a public asset URL. Apostrophes and colons come from a system serif via the "Belgiano Fix" face (unicode-range). Word-spacing is 0.08em.
- Power-ups panel: the Emergent pill (44px) is centred in the top row on screens ≥560px wide and gets its own bottom row on phones. The panel's max-height is 36dvh minus the safe area, with a bottom margin of 16px plus the safe area. Tiles are 120–150px tall with a 52px icon. Checked at 1440×900, 1280×720, 1366×768, 390×844 and 360×740.
- Open from iteration_18: unemployed pill copy may truncate on phones; the "(you)" tag is 14px on desktop; the HUD days number needs tabular-nums; the tooltip has no background.

## 2026-11-27: Faster flow
- Intro is now one line ("Morning. I'm the new hire.") and the input appears during it. Idle banter waits 15s and plays at most once.
- Scanning shows 2 lines, and the reveal starts as soon as the analysis returns.
- Reveal is 5 beats: the roast, then "Meet your replacements" with all critters popping together, then 3 short critter intros with 0.1s gaps, the main critter landing, and one worker reaction. Skip jumps to the result card.
- Result card: SHARE (primary), POWER-UPS, Watch again and Scan my resume as text links. Share opens directly.
- Power-ups: one line of 5 words or fewer per equip, 0.6s fly-in, and an EQUIP ALL button.
- Backend: the second "shorten" AI call is skipped when a boss line is ≤10 words. The model stays Claude Opus 5.5 (5–10s). The ANALYZE_MS log line records timings.
- Fixed voice lines are preloaded at page load (FIXED_LINES in lines.js).
- Open: the roast-line voice waits about 1–3s for TTS; "I'm a {job}." isn't prefetched; long tile names are ellipsized on phones; "Share my game over" wraps at 390px.

## 2026-11-27: Voice sync
- Backend voice key is v2|who|voice|speed|text, with a .json sidecar that is checked on every cache hit. /voice/batch returns meta {who, voice, text}. The preview cache was cleared.
- Client: one VOICE_FX config (bot robot filter; critter pitch keyed by name hash). A clip is used only if its meta matches the exact text and speaker. Clips are decoded with OfflineAudioContext. No speechSynthesis fallback.
- Lamp tap: the line waits for a running AudioContext, then 150ms. First lines wait 1.5s before the caption, then up to 5s for audio. Intro clips are requested at module load. The job line is prefetched while typing and preloaded on submit. When the result is ready, the scan screen lets the current line finish (3.5s cap).
- 2026-11-27: Voice audit. Fixed finishCurrent dropping the opening "first" lines when the scan returns; the cap is now 7s. Report: iteration_21.json.
- 2026-11-28: Typing, idle and reaction lines wait 1.5s for their voice before showing the caption (readyMs). The reveal roast line is marked first, so it waits 1.5s, then up to 5s for audio. Real-Safari audit is still pending; WebKit is not available in the test env.

## 2026-12-03: Fonts, faster scan, room props
- Fonts: Russo One for headings (0.03em spacing) and Patrick Hand for the worker, both from public artifact URLs in fonts.css. Robot World and Creativo files and humanSafe removed. tc() and the server title_case now always Title Case, keeping acronyms and mixed-case words. Analyze saves job_title in title case.
- Scan: claude-haiku-5-5 with thinking disabled; max_tokens 1100 for quick, 1800 for resume. The response includes timing {ai, match, server_total}, and the SCAN_MS log line records it. The client waits for the first 2 reveal clips (3s cap) and logs window.__dbaiScanTimings.
- Props in lib/deskProps.js: side walls, poster, clock (faster during scan), corkboard, string lights, rug, plant, cabinet with a YOUR STUFF crate on top, cooler with bubbles, coat stand, paper boxes. Clutter is hidden in portrait.
- Open: Singer and UGC Creator get 0 critters (no catalog candidates); the rug is barely visible; long tile names clamp on phones.
- 2026-12-03: Fallback critters: added singer/UGC/creator aliases and GENERIC_TOOLS for jobs with no match. sanitize_tools fills up to 3 tools and keeps their days distinct. Tile names use FitName (4 words; shrink, then mixed case, 10px minimum). Prop jokes: tapping the poster, clock or cooler (props.hit, onProp in App, PROP_JOKES in lines.js) works on the title and power-ups screens.
- 2026-12-03: Prop jokes are added for the coat stand, plant and string lights (an invisible hit box sits along the lights). A mouse hover glow (pulsing warm emissive) and pointer cursor show via props.setHover / desk.setPropsActive, active only on the title and power-ups screens.
- 2026-12-03: The one-time PROP_HINT plays after 20s of no activity on the title screen (dialogue.idleFor). It shows once per browser (localStorage dbai_prop_hint) and is voiced and preloaded.
- 2026-12-03: Office Explorer easter egg: tapping all 6 props (dbai_props_seen) unlocks dbai_explorer, plays EXPLORER_LINE plus a level-up sound, and puts a mint "Office Explorer" badge on the portrait and story share cards. The 10th prop tap in a session plays "Are you working, or exploring?". The plant moved to (-3.2, 0, -2.85) so it is tappable on desktop. Not reachable on phones (clutter props are hidden in portrait).
- 2026-12-07: Phone optimisation: three.js scripts load with defer, Exo 2 loads non-blocking, PowerUpsScreen is lazy-loaded, adaptive 3D tiers (dprCap, lite, low props), 44px tap targets, viewport-fit=cover, the native-share PNG is pre-made ("Making card…"), label "Share" below 400px.
- 2026-12-07: Result card redesign: DaysRing countdown, stat chips, threat tag, 5-segment ThreatMeter, also-coming tool pills, AI-can't-eat chips. Power-ups: trading-card tiles (96/72px icon, big +days, stat bar with shine, stars, stripes, faded icon, check badge, EQUIPPED stamp behind content), DaysMeter, equip line "This week: <first_step>".
- 2026-12-07: First-scan speed: /api/warmup (DB ping, tool index, TTS module, LLM connection warmed with a max_tokens=0 request that is rejected, so nothing is billed) is called on page load and at startup. The roast voice is generated while the AI streams (boss_watcher). Fixed voice lines are pre-baked to frontend/public/voice + manifest.json by `node scripts/bake-voices.mjs http://localhost:8001/api /app/backend/voice_cache` (re-run when fixed lines change). GZip middleware added. Shaders are pre-compiled with renderer.compile, including every critter kind.
- 2026-12-07: words() drops dangling connectors and possessives; power-up skills are allowed up to 6 words / 40 chars.
