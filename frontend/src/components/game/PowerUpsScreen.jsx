import { useEffect, useMemo, useRef, useState } from "react";
import { toPng } from "html-to-image";
import { toast } from "sonner";
import { Trophy } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "../ui/dialog";
import { CountUp, QuickTag, Screen, TopBar } from "./Ui";
import { PortraitCard, LinkCard } from "./ShareCards";
import { ScoreTable } from "./Leaderboard";
import { PowerUpStep } from "./PowerUpStep";
import { ShareStep } from "./ShareStep";
import { desk } from "../../lib/desk3d";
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
    <DialogContent data-testid="hiscores-dialog" className="glass !rounded-[28px] text-[var(--fg)] max-w-[620px] w-[calc(100%-24px)] p-5 md:p-7 [&>button]:text-[var(--fg)]">
      <DialogTitle className="font-fred font-semibold text-[22px]">{title}</DialogTitle>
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
  const [still, setStill] = useState(null);
  const powerUps = useMemo(() => result.power_ups
    .map((p, i) => ({ ...p, days_bonus: p.days_bonus || [120, 180, 240][i] }))
    .sort((a, b) => a.days_bonus - b.days_bonus), [result.power_ups]);
  const total = Math.min(99999, result.days + picked.reduce((t, i) => t + powerUps[i].days_bonus, 0));
  const levelled = picked.length === powerUps.length ? { from: result.days, to: total } : null;
  const host = appHost();
  const me = { score_id: result.score_id, initials: result.initials, job_title: result.job_title, days: result.days };
  const rows = team ? buildRows(team.scores, me) : buildRows(padScores(globalScores, 4), me);
  const link = shareUrl(team?.code);
  const msg = `Game over. Continue? ${levelled ? `${result.days} days, levelled up to ${total}` : result.days} days before ${result.replacement_name} takes my job as ${result.job_title}. Can you last longer? ${link}`;

  useEffect(() => {
    const t = setTimeout(() => setStill(desk.snapshot(1080, 760) || null), 400);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [step]);

  const downloadCards = async () => {
    sfx.click();
    setBusy(true);
    try {
      await document.fonts.ready;
      const opts = { pixelRatio: 1, cacheBust: true };
      download(await toPng(portraitRef.current, { ...opts, width: 1080, height: 1350 }), `game-over-${total}-days.png`);
      download(await toPng(linkRef.current, { ...opts, width: 1200, height: 627 }), "office-hi-scores.png");
      sfx.jackpot();
      toast.success("2 share cards saved");
    } catch {
      toast.error("Couldn't make the cards. Try again.");
    }
    setBusy(false);
  };

  const extra = (
    <>
      <span className="pill !min-h-[44px] !px-3 sm:!px-4 !cursor-default hover:!transform-none text-[13px] sm:text-[15px] !gap-1.5" data-testid="powerups-hud-days">
        Continue? <b className="text-[var(--accent)]"><CountUp value={total} testid="hud-days-counter" /></b> <span className="hidden sm:inline">days</span>
      </span>
      <button className="pill !min-h-[44px] !px-0 w-11 sm:w-auto sm:!px-4 text-[15px]" onClick={() => { sfx.click(); setScoresOpen(true); }} data-testid="hud-hiscores-button">
        <Trophy size={16} /> <span className="hidden sm:inline">Hi-scores</span>
      </button>
    </>
  );

  return (
    <Screen testid="powerups-screen" fit={step === "A"}>
      <TopBar testid="powerups-hud" extra={extra} />
      {result.mode === "quick" && step !== "A" && <div className="pointer-events-auto flex justify-center mt-3"><QuickTag /></div>}
      {step === "A" ? (
        <PowerUpStep result={result} powerUps={powerUps} picked={picked} setPicked={setPicked} total={total} onNext={() => setStep("B")} onFullScan={onFullScan} />
      ) : (
        <ShareStep result={result} levelled={levelled} still={still} host={host} link={link} msg={msg} busy={busy} onDownload={downloadCards} onTeam={onTeam} onBack={() => setStep("A")} onRestart={onRestart} />
      )}
      <HiScores open={scoresOpen} onOpenChange={setScoresOpen} rows={rows} title={team ? `Office hi-scores · ${team.name}` : "Longest survivors"} />
      <div aria-hidden="true" style={{ position: "fixed", left: -10000, top: 0, pointerEvents: "none" }}>
        <PortraitCard ref={portraitRef} r={result} host={host} levelled={levelled} still={still} />
        <LinkCard ref={linkRef} rows={rows} host={host} title={team ? team.name : "days left"} still={still} />
      </div>
    </Screen>
  );
}
