import { useEffect, useMemo, useRef, useState } from "react";
import { toPng } from "html-to-image";
import { toast } from "sonner";
import { Frame, Hud, CountUp } from "./Crt";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "../ui/dialog";
import { PortraitCard, LinkCard } from "./ShareCards";
import { ScoreTable } from "./Leaderboard";
import { PowerUpStep } from "./PowerUpStep";
import { ShareStep } from "./ShareStep";
import { QuickTag } from "./Sprites";
import { appHost, buildRows, padScores, shareUrl } from "../../lib/api";
import { sfx } from "../../lib/sound";

const download = (url, name) => {
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
};

const HiScores = ({ open, onOpenChange, rows, title }) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent data-testid="hiscores-dialog" className="bg-black border-4 border-[#29ADFF] rounded-none text-[#FFF1E8] max-w-[620px] w-[calc(100%-24px)] p-5 md:p-7 [&>button]:text-[#FFF1E8]">
      <DialogTitle className="font-ps text-[14px] md:text-[16px] text-[#29ADFF]">{title}</DialogTitle>
      <DialogDescription className="sr-only">Hi-score table</DialogDescription>
      <ScoreTable rows={rows} testid="result-leaderboard" />
    </DialogContent>
  </Dialog>
);

export default function PowerUpsScreen({ result, team, globalScores, onTeam, onRestart, onFullScan }) {
  const portraitRef = useRef(null);
  const linkRef = useRef(null);
  const [step, setStep] = useState("A");
  const [busy, setBusy] = useState(false);
  const [scoresOpen, setScoresOpen] = useState(false);
  const [picked, setPicked] = useState([]);
  const powerUps = useMemo(() => result.power_ups
    .map((p, i) => ({ ...p, days_bonus: p.days_bonus || [120, 180, 240][i] }))
    .sort((a, b) => a.days_bonus - b.days_bonus), [result.power_ups]);
  const total = Math.min(9999, result.days + picked.reduce((t, i) => t + powerUps[i].days_bonus, 0));
  const maxed = picked.length === powerUps.length;
  const levelled = maxed ? { from: result.days, to: total } : null;
  const host = appHost();
  const me = { score_id: result.score_id, initials: result.initials, job_title: result.job_title, days: result.days };
  const rows = team ? buildRows(team.scores, me) : buildRows(padScores(globalScores, 4), me);
  const link = shareUrl(team?.code);
  const msg = `GAME OVER. CONTINUE? ${levelled ? `${result.days} DAYS, LEVELLED UP TO ${total}` : result.days} DAYS before ${result.replacement_name} takes my job as ${result.job_title}. Can you last longer? ${link}`;

  useEffect(() => { window.scrollTo(0, 0); }, [step]);

  const downloadCards = async () => {
    sfx.click();
    setBusy(true);
    try {
      await document.fonts.ready;
      const opts = { pixelRatio: 1, cacheBust: true };
      download(await toPng(portraitRef.current, { ...opts, width: 1080, height: 1350 }), `game-over-${result.days}-days.png`);
      download(await toPng(linkRef.current, { ...opts, width: 1200, height: 627 }), "office-hi-scores.png");
      sfx.jackpot();
      toast.success("2 SHARE CARDS SAVED");
    } catch {
      toast.error("COULD NOT MAKE THE CARDS. TRY AGAIN.");
    }
    setBusy(false);
  };

  const hiBtn = (
    <button key="hi" className="font-ps text-[13px] text-black bg-[#29ADFF] px-2.5 min-h-[36px]" onClick={() => { sfx.click(); setScoresOpen(true); }} data-testid="hud-hiscores-button">
      HI-SCORES
    </button>
  );

  return (
    <Frame tint="crt-green" testid="powerups-screen">
      <div className="relative z-10 px-4 py-5 md:px-10 md:py-7 flex flex-col gap-8 md:gap-10">
        <Hud testid="powerups-hud" extra={hiBtn} items={[["1UP", result.initials], [null, "STAGE 5 — SURVIVAL KIT"], ["CONTINUE?", <span key="d"><CountUp value={total} testid="hud-days-counter" /> DAYS</span>]]} />
        {result.mode === "quick" && <QuickTag />}
        {step === "A" ? (
          <PowerUpStep result={result} powerUps={powerUps} picked={picked} setPicked={setPicked} total={total} onNext={() => setStep("B")} onFullScan={onFullScan} />
        ) : (
          <ShareStep result={result} levelled={levelled} host={host} link={link} msg={msg} busy={busy} onDownload={downloadCards} onTeam={onTeam} onBack={() => setStep("A")} onRestart={onRestart} />
        )}
      </div>
      <HiScores open={scoresOpen} onOpenChange={setScoresOpen} rows={rows} title={team ? `OFFICE HI-SCORES · ${team.name}` : "LONGEST SURVIVORS"} />
      <div aria-hidden="true" style={{ position: "fixed", left: -10000, top: 0, pointerEvents: "none" }}>
        <PortraitCard ref={portraitRef} r={result} host={host} levelled={levelled} />
        <LinkCard ref={linkRef} rows={rows} host={host} title={team ? team.name : "days left"} />
      </div>
    </Frame>
  );
}
