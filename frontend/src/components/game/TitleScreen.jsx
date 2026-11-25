import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Popover, PopoverTrigger, PopoverContent } from "../ui/popover";
import { Frame, Hud } from "./Crt";
import { Boss } from "./Sprites";
import { ScoreTable } from "./Leaderboard";
import { padScores } from "../../lib/api";
import { sfx } from "../../lib/sound";

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];

const CoinSlot = ({ onFile }) => {
  const [drag, setDrag] = useState(false);
  const ref = useRef(null);
  const take = (f) => {
    if (!f) return;
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) return toast.error("PDF ONLY. INSERT A REAL COIN.");
    if (f.size > 8 * 1024 * 1024) return toast.error("FILE TOO BIG. MAX 8MB.");
    onFile(f);
  };
  return (
    <button
      type="button"
      data-testid="resume-coin-slot-dropzone"
      onClick={() => ref.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); take(e.dataTransfer.files?.[0]); }}
      className="self-center w-full max-w-[300px] p-4 flex flex-col items-center gap-3 cursor-pointer"
      style={{ background: drag ? "#FFEC27" : "#C2C3C7", boxShadow: "inset -4px -4px 0 #7E7E8A, inset 4px 4px 0 #FFFFFF" }}
    >
      <span className="w-[150px] h-[14px] bg-black" style={{ boxShadow: "inset 0 3px 0 #2A2A35" }} />
      <span className="font-ps text-[13px] text-black">PDF · 1 RESUME</span>
      <span className="text-[22px] text-black leading-none">TAP OR DROP TO INSERT</span>
      <input ref={ref} type="file" accept="application/pdf,.pdf" className="hidden" data-testid="resume-file-input" onChange={(e) => take(e.target.files?.[0])} />
    </button>
  );
};

const LinkedInHelp = () => (
  <Popover>
    <PopoverTrigger asChild>
      <button data-testid="linkedin-pdf-help-link" className="self-center text-[22px] text-[#29ADFF] underline underline-offset-4 min-h-[44px]">How to get your LinkedIn PDF</button>
    </PopoverTrigger>
    <PopoverContent data-testid="linkedin-pdf-help-popup" className="bg-black border-4 border-[#29ADFF] rounded-none text-[#FFF1E8] w-[300px] p-4 font-vt">
      <p className="text-[22px] leading-tight">On LinkedIn (desktop): open your profile → More → Save to PDF. Then drop it here.</p>
      <p className="text-[22px] leading-tight text-[#00E436] mt-2">On mobile? Use Quick Play.</p>
    </PopoverContent>
  </Popover>
);

const ModeHead = ({ color, title, sub, lit, onClick, testid }) => (
  <button onClick={onClick} data-testid={testid} aria-expanded={lit} className="w-full text-left px-4 py-3.5 flex flex-col gap-1.5" style={{ background: lit ? color : "#1D2B53", color: lit ? "#000" : "#FFF1E8" }}>
    <span className="font-ps text-[16px] md:text-[20px] flex justify-between">{title}<span className="md:hidden">{lit ? "▼" : "▶"}</span></span>
    <span className="text-[24px] leading-none">{sub}</span>
  </button>
);

const FullScan = ({ onStart }) => {
  const [text, setText] = useState("");
  return (
    <div className="p-4 md:p-5 flex flex-col gap-4">
      <CoinSlot onFile={(file) => { sfx.coin(); onStart({ file }); }} />
      <LinkedInHelp />
      <span className="text-[24px] text-[#C2C3C7] text-center">— OR PASTE YOUR EXPERIENCE INSTEAD —</span>
      <textarea
        data-testid="resume-paste-textarea"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={4}
        placeholder="Senior Manager, Strategy. Led cross-functional stakeholder alignment..."
        className="bg-black border-4 border-[#FFEC27] text-[#FFEC27] p-3 text-[24px] leading-tight outline-none resize-y"
      />
      <button data-testid="paste-start-button" className="btn btn-y" disabled={text.trim().length < 40} onClick={() => { sfx.coin(); onStart({ text }); }}>START</button>
      <span className="text-[24px] text-[#00E436]" data-testid="privacy-note">We read it once. We don't keep it.</span>
    </div>
  );
};

const QuickPlay = ({ onStart }) => {
  const [job, setJob] = useState("");
  const go = () => { if (job.trim().length >= 2) { sfx.coin(); onStart({ jobTitle: job.trim() }); } };
  return (
    <div className="p-4 md:p-5 flex flex-col gap-4">
      <label htmlFor="quick-job" className="font-ps text-[13px] md:text-[14px] text-[#00E436]">TYPE YOUR JOB TITLE</label>
      <input
        id="quick-job"
        data-testid="quick-play-job-input"
        value={job}
        maxLength={60}
        onChange={(e) => setJob(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && go()}
        placeholder="e.g. Senior Marketing Manager"
        className="h-[56px] bg-black border-4 border-[#00E436] text-[#00E436] px-3 text-[28px] outline-none"
      />
      <button data-testid="quick-play-start-button" className="btn btn-g" disabled={job.trim().length < 2} onClick={go}>START</button>
    </div>
  );
};

const ModePicker = ({ onStart, initialMode }) => {
  const [mode, setMode] = useState(initialMode);
  const desk = window.matchMedia("(min-width: 768px)").matches;
  const pick = (m) => { sfx.click(); setMode(m); };
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-8" data-testid="mode-picker">
      <div className="border-4 border-[#FFEC27] flex flex-col" data-testid="full-scan-panel">
        <ModeHead testid="full-scan-tab" color="#FFEC27" title="FULL SCAN" sub="Resume or LinkedIn PDF · most accurate" lit={desk || mode === "full"} onClick={() => pick("full")} />
        <div className={mode === "full" ? "block" : "hidden md:block"}><FullScan onStart={onStart} /></div>
      </div>
      <div className="border-4 border-[#00E436] flex flex-col md:order-none order-first" data-testid="quick-play-panel">
        <ModeHead testid="quick-play-tab" color="#00E436" title="QUICK PLAY" sub="10 seconds · no upload" lit={desk || mode === "quick"} onClick={() => pick("quick")} />
        <div className={mode === "quick" ? "block" : "hidden md:block"}><QuickPlay onStart={onStart} /></div>
      </div>
    </div>
  );
};

export default function TitleScreen({ scores, team, onStart, onTeam, onOverload, initialMode }) {
  const seq = useRef([]);
  const taps = useRef(0);
  useEffect(() => {
    const h = (e) => {
      seq.current = [...seq.current, e.key].slice(-10);
      if (KONAMI.every((k, i) => seq.current[i] === k)) onOverload();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onOverload]);

  const credit = () => { taps.current += 1; if (taps.current >= 5) { taps.current = 0; onOverload(); } };

  return (
    <Frame testid="title-screen">
      <div className="relative z-10 px-4 py-5 md:px-12 md:py-8 flex flex-col items-center gap-6 md:gap-7">
        <div className="self-stretch">
          <Hud testid="title-hud" items={[["1UP", "000000"], ["HI-SCORE", "999999"], [null, <button key="c" onClick={credit} data-testid="credit-counter" className="font-ps">CREDIT 00</button>]]} />
        </div>
        <h1 className="font-ps logo text-center mt-2" data-testid="title-logo">DAYS BEFORE AI<br />TAKES YOUR JOB</h1>
        <span className="font-ps blink text-[13px] md:text-[20px] text-center" data-testid="insert-resume-blink">INSERT RESUME TO START</span>
        {team && (
          <div className="font-ps text-[13px] md:text-[14px] text-black bg-[#00E436] px-3 py-2 text-center leading-relaxed" data-testid="team-join-banner">
            2P MODE: JOINING {team.name} ({team.code})
          </div>
        )}
        <div className="self-stretch"><ModePicker onStart={onStart} initialMode={initialMode} /></div>
        <div className="self-stretch">
          <div className="panel p-5 md:p-6 flex flex-col gap-4" data-testid="longest-survivors-panel">
            <div className="flex items-center justify-between">
              <span className="font-ps text-[14px] md:text-[16px] text-[#29ADFF]">LONGEST SURVIVORS</span>
              <Boss size={48} />
            </div>
            <ScoreTable rows={padScores(scores)} testid="global-leaderboard" showYouRow highlightMe={false} />
            <button data-testid="title-challenge-team-button" className="btn btn-g justify-between mt-auto w-full" style={{ "--sh": "#1D2B53" }} onClick={() => { sfx.click(); onTeam(); }}>
              <span>2P: CHALLENGE YOUR TEAM</span><span>→</span>
            </button>
          </div>
        </div>
        <div className="self-stretch flex justify-between font-ps text-[13px] text-[#C2C3C7] pb-2">
          <span data-testid="title-footer">© 2026 BUILT ON EMERGENT</span>
          <span className="hidden md:inline">CREDIT 00</span>
        </div>
      </div>
    </Frame>
  );
}
