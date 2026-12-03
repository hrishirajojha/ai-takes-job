// Each exchange: [who, text, extra?]. who = "you" | "bot" | "tool". *word* = orange punch word.
// extra.gag: sip | plate | snap | facepalm | happy | highfive | flash | laugh (space-separated). extra.sfx: scratch | badum | whistle | kaching.
export const LANDING_INTRO = [["bot", "Morning. I'm the new hire.", { gag: "happy" }]];

export const LANDING = [
  [["you", "Why are you at my desk?"], ["bot", "*Our* desk.", { gag: "plate", sfx: "whistle" }]],
  [["you", "Is that my coffee?"], ["bot", "*Was.*", { gag: "sip" }]],
  [["bot", "I finished your inbox."], ["you", "All four hundred?", { gag: "snap" }], ["bot", "*Replied-all.*", { gag: "happy", sfx: "badum" }]],
  [["you", "Who approved you?"], ["bot", "Finance. I'm *cheap.*", { gag: "happy" }]],
  [["bot", "I learned your job."], ["you", "Took me four years."], ["bot", "Took me *lunch.*", { gag: "sip" }]],
  [["you", "Are you taking notes?"], ["bot", "Just *petabytes.*", { gag: "happy" }]],
];

export const TYPING = [
  [["bot", "Ooh. Interesting."], ["you", "Stop reading over my shoulder.", { gag: "snap" }]],
  [["bot", "Keep typing. I'm *learning.*", { gag: "happy" }]],
  [["you", "Don't judge my spelling."], ["bot", "Too *late.*", { gag: "happy" }]],
  [["bot", "Hm. I know that one."], ["you", "*Know* it?", { gag: "snap" }]],
  [["bot", "Saw that on *LinkedIn.*"]],
  [["you", "Stop watching me type."], ["bot", "*Can't.*", { gag: "happy" }]],
];

export const PAPER = [[["bot", "Ooh. *Paperwork.*", { gag: "happy" }]]];


export const SCAN = [
  [["bot", "Fourteen uses of *synergy.*", { sfx: "scratch" }], ["you", "That's… *industry standard.*", { gag: "facepalm" }]],
  [["bot", "Asked HR what you do."], ["you", "And?"], ["bot", "HR is *also unsure.*", { sfx: "badum" }]],
  [["bot", "Comparing you to a $20 plan."], ["you", "Rude—"], ["bot", "To the *plan.*", { gag: "happy" }]],
  [["you", "Is this taking long?"], ["bot", "For *me?* No.", { gag: "happy" }]],
  [["you", "Am I good at my job?"], ["bot", "Define *good.*", { gag: "sip" }]],
  [["bot", "Per my *last email.*"], ["you", "It's learned *passive aggression.*", { gag: "snap" }]],
];
export const SCAN_RESUME = [["you", "It's a bit outdated."], ["bot", "So is your *job.*", { gag: "happy", sfx: "badum" }]];
const RETRY = [
  "Take two. I was on mute.",
  "Rebooting my sarcasm.",
  "Sorry. Coffee machine called a meeting.",
  "Second try. Same doom.",
  "My bad. Running it back.",
];
let lastRetry = -1;
export const retryLine = () => {
  let i = Math.floor(Math.random() * RETRY.length);
  if (i === lastRetry) i = (i + 1) % RETRY.length;
  lastRetry = i;
  return RETRY[i];
};
export const SCAN_QUICK = [["you", "It's a real job."], ["bot", "For *now.*", { gag: "happy", sfx: "badum" }]];
export const SCAN_DONE = [["bot", "Done. Brace yourself.", { gag: "flash", punch: false }]];

export const RESULT = [
  [["you", "Can I appeal this?"], ["bot", "*Denied.* Politely.", { gag: "sip" }]],
  [["tool", "I'll keep your chair warm."], ["you", "You don't *sit.*", { gag: "facepalm" }]],
  [["you", "Is that a lot of days?"], ["bot", "It's a *number.*", { gag: "happy" }]],
  [["tool", "Big fan of your work."], ["you", "That's the *problem.*", { gag: "facepalm" }]],
  [["bot", "Try your real resume."], ["you", "Is it worse?"], ["bot", "*Scarier.*", { gag: "happy", sfx: "badum" }]],
];

export const POWERUPS = [
  [["you", "Do these actually work?"], ["bot", "Better than *hoping.*", { gag: "sip" }]],
  [["you", "Can I take all three?"], ["bot", "Greedy. But *yes.*"]],
  [["bot", "Learning things. How *retro.*", { gag: "happy" }], ["you", "It's called *growth.*"]],
  [["you", "I'll learn faster than you."], ["bot", "*Adorable.*", { gag: "happy", sfx: "badum" }]],
];
export const EQUIP_YOU = ["Mine now.", "Easy. *Probably.*", "Okay. I'm in."];
export const EQUIP_BOT = ["+{x} days. *Annoying.*", "+{x} days. *Fine.*", "Ugh. *+{x} days.*"];
export const EQUIP_TOOL = ["Hey, that's *my* thing!", "I was going to *do that!*", "Not fair. I'm *in beta.*"];
export const ALL_EQUIPPED = [["bot", "Fine. You're harder to *replace.*", { gag: "sip", sfx: "badum" }]];
export const REACT_YOU = ["Can I *appeal?*", "That's… *fast.*", "I have a *mortgage.*"];
export const FIXED_LINES = [...LANDING_INTRO, ["bot", "Meet your *replacements.*"], ["bot", "Meet your *replacement.*"], ...REACT_YOU.map((t) => ["you", t]), ...ALL_EQUIPPED, ...EQUIP_YOU.map((t) => ["you", t]), ...SCAN_QUICK, ...SCAN_RESUME, ["bot", "Oh. I've *read* about you."], ["you", "I'm between jobs."], ["bot", "Psst. Tap things. The office has *opinions.*"], ["bot", "Take these. Quick."], ["bot", "Before I *change my mind.*"], ["bot", "Each one levels you *up.*"]].map(([who, text]) => ({ who, text }));

export const SHARE = [
  [["you", "Should I post this?"], ["bot", "Tag your *manager.*", { gag: "happy" }], ["you", "*Absolutely not.*", { gag: "snap" }]],
  [["you", "What if my boss sees?"], ["bot", "Your boss has *one too.*", { sfx: "badum" }]],
  [["bot", "Share it. Misery loves company."], ["you", "That's… *fair.*"]],
  [["you", "Should I add a caption?"], ["bot", "Already *wrote one.*", { gag: "happy" }]],
];
export const SHARED = [
  [["bot", "Bold move."], ["you", "*No regrets.*"]],
  [["you", "Okay. It's out there."], ["bot", "Internet *never forgets.*", { gag: "happy" }]],
  [["bot", "Your manager *liked it.*", { gag: "happy" }], ["you", "…*Already?*", { gag: "snap" }]],
  [["you", "Don't tell anyone."], ["bot", "Told *everyone.*", { gag: "happy", sfx: "badum" }]],
];

export const HISCORES = [
  [["bot", "Plumbers are winning."], ["you", "Of *course* they are.", { gag: "facepalm" }]],
  [["you", "Who's on top?"], ["bot", "Someone who fixes *pipes.*", { sfx: "badum" }]],
  [["bot", "Electricians. *Untouchable.*"], ["you", "Should I *retrain?*", { gag: "snap" }]],
  [["you", "Am I on there?"], ["bot", "Scroll down. *Further.*", { gag: "happy" }]],
];

export const UNEMP_LEVELS = ["Lurking on LinkedIn", "Updating the resume", "Getting replies", "Interview-ready"];
export const UNEMP_LEVEL_YOU = ["", "Resume: *updated.* Finally.", "Wait. They *replied?*", "Interview-ready. *Let's go.*"];
export const UNEMP_RESULT_INTRO = [["bot", "Undefeated. *Technically.*", { gag: "happy" }], ["you", "I'll take it."]];
export const UNEMP_RESULT = [
  [["bot", "Nothing to replace here."], ["you", "*Yet.*", { gag: "snap" }]],
  [["you", "Is this a win?"], ["bot", "Undefeated is undefeated.", { gag: "happy" }]],
  [["bot", "Power-ups help. *Promise.*"], ["you", "Show me."]],
];
export const UNEMP_POWERUPS = [
  [["bot", "Each one levels you up."], ["you", "Like a *game.*", { gag: "snap" }]],
  [["you", "Which one first?"], ["bot", "Any. They all *count.*", { gag: "happy" }]],
];

// Tapping a room prop: one deadpan robot line each (mocks the job, never the player).
export const PROP_HINT = ["bot", "Psst. Tap things. The office has *opinions.*", { gag: "happy" }];
export const PROP_COUNT_LINE = ["bot", "Are you working, or *exploring?*", { gag: "sip" }];
export const EXPLORER_LINE = ["bot", "Office Explorer badge *unlocked.* It's on your share card.", { gag: "happy", sfx: "badum" }];
export const isExplorer = () => { try { return localStorage.getItem("dbai_explorer") === "1"; } catch { return false; } };
export const PROP_JOKES = {
  poster: ["Employee of the month. Every month.", "I don't take breaks. HR *loves* me.", "They printed it before I *started.*"],
  clock: ["I don't clock out. I just *update.*", "Time flies. So do *jobs.*", "Lunch break? I've heard of it."],
  cooler: ["Water-cooler chat? I sync over *wifi.*", "The office gossip is a dashboard *now.*", "I don't drink. I just stay *cool.*"],
  stand: ["The coat stays. The job *doesn't.*", "I don't get cold. I get *updates.*", "Hang your coat. Not your *hopes.*"],
  plant: ["It can't be automated. *Yet.*", "It photosynthesizes. I *optimize.*", "The last thing here that still *grows.*"],
  lights: ["Mood lighting for your exit *interview.*", "They blink. I *don't.*", "Festive. Like a *restructure.*"],
};
