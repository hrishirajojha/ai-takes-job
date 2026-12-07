import { preloadVoices, prepareVoices } from "../../lib/voice";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Lock, SendHorizontal } from "lucide-react";
import { Popover, PopoverTrigger, PopoverContent } from "../ui/popover";
import { Caption, Screen, TopBar, frame } from "./Ui";
import { ScoreTable } from "./Leaderboard";
import { desk } from "../../lib/desk3d";
import { isMine, padScores, spokenJob, tc } from "../../lib/api";
import { useReducedMotion } from "../../lib/hooks";
import { sfx } from "../../lib/sound";
import { dialogue, useLine } from "../../lib/dialogue";
import { HISCORES, LANDING, PROP_HINT, LANDING_INTRO, PAPER, TYPING } from "../../lib/lines";

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
const article = (j) => (/^[A-Z]{2}/.test(j) ? (/^[AEFHILMNORSX]/.test(j) ? "an" : "a") : /^[aeiou]/i.test(j) ? "an" : "a");
const shortJob = (j) => tc(j).replace(/^(Senior|Junior|Lead|Principal|Head Of|Chief)\s+/i, "");

const LinkedInHelp = () => (
  <Popover>
    <PopoverTrigger asChild>
      <button data-testid="linkedin-pdf-help-link" className="text-[14px] sm:text-[15px] text-[var(--cyan)] underline underline-offset-4 min-h-[48px]">How to get your LinkedIn PDF</button>
    </PopoverTrigger>
    <PopoverContent data-testid="linkedin-pdf-help-popup" className="glass !rounded-[20px] text-[var(--fg)] w-[290px] p-4 text-[15px] leading-[1.4] font-body">
      <p>On LinkedIn: open your profile → More → Save to PDF. Then upload it here (Files, Drive and Downloads all work).</p>
      <p className="text-[var(--mint)] mt-2">On mobile? Just type your job title.</p>
    </PopoverContent>
  </Popover>
);

export default function TitleScreen({ scores, team, onStart, onOverload, initialMode }) {
  const reduced = useReducedMotion();
  const line = useLine();
  const typingT = useRef(null);
  const [asked, setAsked] = useState(true);
  const [job, setJob] = useState("");
  const [busy, setBusy] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [drag, setDrag] = useState(false);
  const [kb, setKb] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return undefined;
    const on = () => setKb(Math.max(0, window.innerHeight - vv.height - vv.offsetTop));
    vv.addEventListener("resize", on); vv.addEventListener("scroll", on);
    return () => { vv.removeEventListener("resize", on); vv.removeEventListener("scroll", on); };
  }, []);
  const phone = typeof window !== "undefined" && window.innerWidth < 560;
  const fileRef = useRef(null);
  const timers = useRef([]);
  const busyRef = useRef(false);
  busyRef.current = busy;

  const later = (ms, fn) => timers.current.push(setTimeout(fn, reduced ? Math.min(ms, 300) : ms));

  useEffect(() => {
    desk.setMode("title"); desk.talk(null); desk.slump(false); desk.hideItems(); desk.clearTools(); desk.clearPaper();
    desk.setNameplate("YOUR JOB HERE"); frame("title");
    desk.setHandlers({ onTap: null, onItem: null, onDesk: () => !busyRef.current && fileRef.current?.click(), onMonitor: () => { sfx.click(); setZoom(true); } });
    const intro = initialMode === "full" ? [["bot", window.innerWidth < 560 ? "Upload your resume. I'll read it." : "Drop your resume on the desk."]] : LANDING_INTRO;
    dialogue.screen("title", { botName: "The new hire", intro, idle: LANDING, idleAfter: 15000, idleMax: 1, reactions: { typing: TYPING, paper: PAPER, hiscores: HISCORES } });
    later(250, () => {
      setAsked(true);
      if (initialMode === "full") { desk.deskGlow(true); later(1800, () => desk.deskGlow(false)); }
    });
    const keys = [];
    const k = (e) => { keys.push(e.key); keys.splice(0, keys.length - 10); if (KONAMI.every((x, i) => keys[i] === x)) onOverload(); };
    window.addEventListener("keydown", k);
    return () => {
      timers.current.forEach(clearTimeout); clearTimeout(typingT.current);
      dialogue.stop("title");
      window.removeEventListener("keydown", k);
      desk.setHandlers({ onDesk: null, onMonitor: null }); desk.deskGlow(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { desk.setScores(padScores(scores).map((r) => ({ mine: isMine(r), job: shortJob(r.job_title), days: Number(r.days).toLocaleString("en-US") }))); }, [scores]);
  useEffect(() => { frame(zoom ? "monitor" : "title"); if (zoom) dialogue.react("hiscores"); }, [zoom]);

  const takeFile = async (f) => {
    if (!f || busyRef.current) return;
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) return toast.error("PDF only, please.");
    if (f.size > 8 * 1024 * 1024) return toast.error("That file is over 8MB.");
    sfx.coin(); setBusy(true); setZoom(false); desk.deskGlow(false);
    desk.dropPaper();
    onStart({ file: f });
  };

  useEffect(() => {
    const over = (e) => { if ([...(e.dataTransfer?.types || [])].includes("Files")) { e.preventDefault(); setDrag(true); desk.deskGlow(true); } };
    const leave = (e) => { if (!e.relatedTarget) { setDrag(false); desk.deskGlow(false); } };
    const drop = (e) => { e.preventDefault(); setDrag(false); desk.deskGlow(false); takeFile(e.dataTransfer?.files?.[0]); };
    window.addEventListener("dragover", over); window.addEventListener("dragleave", leave); window.addEventListener("drop", drop);
    return () => { window.removeEventListener("dragover", over); window.removeEventListener("dragleave", leave); window.removeEventListener("drop", drop); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const meLine = (j) => {
    const sj = spokenJob(j);
    return /unemploy|jobless|between jobs|looking for|laid off|open to work|no job|job ?seek/i.test(j) ? "I'm between jobs." : `I'm ${article(sj)} ${sj}.`;
  };
  // One-time hint (per browser) after 20s of no activity on the title screen.
  useEffect(() => {
    if (localStorage.getItem("dbai_prop_hint")) return undefined;
    const iv = setInterval(() => {
      if (busyRef.current || dialogue.busy() || dialogue.idleFor() < 20000) return;
      clearInterval(iv);
      localStorage.setItem("dbai_prop_hint", "1");
      dialogue.say([PROP_HINT]);
    }, 1000);
    return () => clearInterval(iv);
  }, []);
  const submit = (e) => {
    e.preventDefault();
    const j = job.trim();
    if (j.length < 2 || busy) return;
    sfx.coin(); setBusy(true); setJob(""); clearTimeout(typingT.current);
    desk.setNameplate(j);
    const say = [["you", meLine(j), { first: true }], ["bot", "Oh. I've *read* about you.", { gag: "happy", first: true }]];
    preloadVoices(say.map(([who, text]) => ({ who, text })));
    onStart({ jobTitle: j, say });
  };

  return (
    <Screen testid="title-screen">
      <TopBar testid="title-hud" />
      {line && <Caption line={line} testid="title-caption" />}
      {drag && <div className="fixed inset-x-0 top-[45%] z-20 text-center font-fred font-semibold text-[22px] text-[var(--accent)] drop-shadow-[0_2px_10px_rgba(0,0,0,.8)] pointer-events-none" data-testid="drop-hint">Drop it on the desk</div>}
      <div className="flex-1" />
      {zoom ? (
        <div className="pointer-events-auto flex justify-center pb-[calc(env(safe-area-inset-bottom,0px)+24px)]">
          <button className="pill" onClick={() => { sfx.click(); setZoom(false); }} data-testid="monitor-back-button"><ArrowLeft size={18} /> Back</button>
        </div>
      ) : (
        <section style={{ transform: kb ? `translateY(-${kb}px)` : undefined }} className={`pointer-events-auto flex flex-col items-center gap-1.5 px-3 pb-[calc(env(safe-area-inset-bottom,0px)+14px)] transition-transform ${asked ? "rise" : "invisible"}`} data-testid="reply-area">
          {team && <span className="rounded-full bg-[var(--mint)] text-[#0E2A20] px-4 py-1.5 text-[14px] sm:text-[15px]" data-testid="team-join-banner">Team mode: joining {team.name} ({team.code})</span>}
          <form onSubmit={submit} className="w-full max-w-[560px] flex items-center gap-2 rounded-full bg-[rgba(30,24,44,.9)] border border-[rgba(255,244,234,.22)] pl-6 pr-2 py-2 shadow-[0_18px_40px_-16px_rgba(0,0,0,.9)] focus-within:border-[var(--accent)]">
            <input
              data-testid="quick-play-job-input"
              aria-label="Your job title"
              value={job}
              maxLength={60}
              disabled={busy}
              onChange={(e) => { setJob(e.target.value); clearTimeout(typingT.current); if (e.target.value.trim().length > 1) typingT.current = setTimeout(() => { prepareVoices([{ who: "you", text: meLine(e.target.value.trim()) }]); dialogue.react("typing", { ifQuiet: true }); }, 700); }}
              placeholder={busy ? "Thinking…" : "Type your job title…"}
              enterKeyHint="send"
              autoComplete="organization-title"
              className="font-body text-[20px] min-[560px]:text-[22px] min-h-[48px] bg-transparent flex-1 min-w-0 outline-none text-[var(--fg)] placeholder:text-[#8f84a3]"
            />
            <button type="submit" data-testid="quick-play-start-button" disabled={job.trim().length < 2 || busy} aria-label={busy ? "Thinking" : "Send"} className="ring-focus w-12 h-12 shrink-0 rounded-full bg-[var(--accent)] text-[var(--ink)] flex items-center justify-center disabled:opacity-40 transition-transform hover:scale-105">
              {busy ? <Loader2 size={20} className="animate-spin" data-testid="quick-play-loading" /> : <SendHorizontal size={20} />}
            </button>
          </form>
          {phone ? (
            <p className="text-[15px] text-[var(--fg)] text-center drop-shadow-[0_2px_6px_rgba(0,0,0,.8)] flex items-center gap-1.5">
              or
              <button data-testid="resume-coin-slot-dropzone" onClick={() => fileRef.current?.click()} className="pill !min-h-[48px] !px-4 !text-[14px]">Upload resume PDF</button>
            </p>
          ) : (
            <p className="text-[15px] text-[var(--fg)] text-center drop-shadow-[0_2px_6px_rgba(0,0,0,.8)]">
              or{" "}
              <button data-testid="resume-coin-slot-dropzone" onClick={() => fileRef.current?.click()} className="underline underline-offset-4 decoration-[var(--accent)] min-h-[48px]">drop your resume on the desk</button>{" "}
              for a personal roast
            </p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-x-4 text-[14px] sm:text-[15px] text-[var(--muted)]">
            <LinkedInHelp />
            <span className="flex items-center gap-1.5 text-[var(--mint)]" data-testid="privacy-note"><Lock size={14} /> We read it once. We don't keep it.</span>
          </div>
          <span className="text-[14px] sm:text-[15px] text-[var(--muted)] text-center" data-testid="title-footer">Tap the monitor for hi-scores · © 2026 Built on Emergent</span>
          <input ref={fileRef} type="file" accept="application/pdf,.pdf" className="hidden" data-testid="resume-file-input" onChange={(e) => takeFile(e.target.files?.[0])} />
        </section>
      )}
      <div className="sr-only"><ScoreTable rows={padScores(scores)} testid="global-leaderboard" /></div>
    </Screen>
  );
}
