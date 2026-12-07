import { useEffect, useMemo, useRef, useState } from "react";
import { toPng } from "html-to-image";
import { dialogue } from "../../lib/dialogue";
import { toast } from "sonner";
import { Trophy } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "../ui/sheet";
import { CountUp, QuickTag, Screen, TopBar } from "./Ui";
import { PortraitCard, LinkCard } from "./ShareCards";
import { ScoreTable } from "./Leaderboard";
import { PowerUpStep } from "./PowerUpStep";
import { ShareStep } from "./ShareStep";
import { desk } from "../../lib/desk3d";
import { appHost, boostScore, buildRows, padScores, shareUrl, tc } from "../../lib/api";
import { UNEMP_LEVELS } from "../../lib/lines";
import { sfx } from "../../lib/sound";

const download = (url, name) => {
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
};

const HiScores = ({ open, onOpenChange, rows, title }) => (
  <Sheet open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) setTimeout(() => { document.body.style.pointerEvents = ""; }, 0); }}>
    <SheetContent side="bottom" data-testid="hiscores-dialog" onCloseAutoFocus={(e) => e.preventDefault()} className="glass h-[100dvh] md:h-[min(100dvh,720px)] !rounded-b-none md:!rounded-t-[28px] !border-0 text-[var(--fg)] p-0 flex flex-col [&>button]:text-[var(--fg)] [&>button]:w-12 [&>button]:h-12 [&>button]:flex [&>button]:items-center [&>button]:justify-center [&>button]:top-[calc(env(safe-area-inset-top,0px)+10px)] [&>button]:right-3 [&>button]:opacity-100">
      <div className="px-5 pt-[calc(env(safe-area-inset-top,0px)+18px)] pb-3 pr-16 md:max-w-[680px] md:mx-auto md:w-full">
        <SheetTitle className="font-fred text-[20px] text-[var(--fg)] truncate">{title}</SheetTitle>
        <SheetDescription className="sr-only">Hi-score table</SheetDescription>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 pb-[calc(env(safe-area-inset-bottom,0px)+16px)] md:max-w-[680px] md:mx-auto md:w-full" data-testid="hiscores-list">
        <ScoreTable rows={rows} testid="result-leaderboard" />
      </div>
    </SheetContent>
  </Sheet>
);

const LevelBar = ({ level }) => (
  <span className="pill !min-h-[48px] !px-3 sm:!px-4 !cursor-default hover:!transform-none !text-[14px] sm:!text-[15px] !gap-2 min-w-0" data-testid="hud-level-bar" aria-label={`Hireability level ${level}: ${UNEMP_LEVELS[level - 1]}`}>
    <b className="text-[var(--accent)] whitespace-nowrap" data-testid="hud-level">Lv {level}</b>
    <span className="flex gap-0.5 lp-hide" aria-hidden="true">{[1, 2, 3, 4].map((i) => <span key={i} className="w-2.5 sm:w-4 h-2 rounded-full transition-colors duration-300" style={{ background: i <= level ? "var(--accent)" : "rgba(255,244,234,.15)" }} />)}</span>
    <span className="hidden md:inline truncate max-w-[180px] lp-hide" data-testid="hud-level-name">{UNEMP_LEVELS[level - 1]}</span>
  </span>
);

const canShareFiles = () => {
  try { return !!navigator.canShare?.({ files: [new File([""], "x.png", { type: "image/png" })] }); } catch { return false; }
};
const isPhone = () => window.matchMedia("(max-width: 559px), (pointer: coarse)").matches;
const toBlob = async (url) => (await fetch(url)).blob();

export default function PowerUpsScreen({ initialStep = "A", result, team, globalScores, onTeam, onRestart, onFullScan }) {
  const portraitRef = useRef(null);
  const linkRef = useRef(null);
  const storyRef = useRef(null);
  const [critter, setCritter] = useState(null);
  const cached = useRef(null);
  const [step, setStep] = useState(initialStep);
  const [busy, setBusy] = useState(false);
  const [scoresOpen, setScoresOpen] = useState(false);
  const [picked, setPicked] = useState([]);
  const [still, setStill] = useState(null);
  const [cardFile, setCardFile] = useState(null);
  const powerUps = useMemo(() => result.power_ups
    .map((p, i) => ({ ...p, days_bonus: p.days_bonus || [120, 180, 240][i] }))
    .sort((a, b) => a.days_bonus - b.days_bonus), [result.power_ups]);
  const un = !!result.unemployed;
  const level = picked.length + 1;
  const total = un ? 0 : Math.min(99999, result.days + picked.reduce((t, i) => t + powerUps[i].days_bonus, 0));
  const levelled = picked.length && !un ? { from: result.days, to: total } : null;
  const [rank, setRank] = useState(result.rank);
  const host = appHost();
  const me = { score_id: result.score_id, job_title: result.job_title, days: total, rank };
  const rows = team ? buildRows(team.scores, un ? null : me) : buildRows(padScores(globalScores.filter((x) => x.id !== result.score_id), 5), un ? null : me);
  const link = shareUrl(team?.code);
  const msg = un ? `AI can't take my job. I don't have one. Hireability: Lv ${level}. Your turn: ${link}` : `Game over. Continue? ${levelled ? `${result.days} days, levelled up to ${total}` : result.days} days before ${result.replacement_name} takes my job as ${tc(result.job_title)}. Can you last longer? ${link}`;

  useEffect(() => {
    const t = setTimeout(() => { setStill(desk.snapshot(1080, 760) || null); setCritter(desk.critterShot(0, 480) || null); }, 400);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [step]);
  useEffect(() => {
    if (!picked.length || !result.score_id) return;
    boostScore(result.score_id, total).then((r) => setRank(r.rank)).catch(() => null);
  }, [total]); // eslint-disable-line react-hooks/exhaustive-deps

  const opts = { pixelRatio: 1, cacheBust: true };
  const mainCard = async () => {
    if (cached.current?.total === total + level * 1e6) return cached.current.url;
    await document.fonts.ready;
    const story = isPhone();
    const url = await toPng(story ? storyRef.current : portraitRef.current, { ...opts, width: 1080, height: story ? 1920 : 1350 });
    const file = new File([await toBlob(url)], `game-over-${un ? "undefeated" : `${total}-days`}.png`, { type: "image/png" });
    cached.current = { total: total + level * 1e6, url, story, file };
    setCardFile(file);
    return url;
  };
  useEffect(() => {
    if (step !== "B" || !still) return undefined;
    setCardFile(null);
    const t = setTimeout(() => { mainCard().catch(() => null); }, 300);
    return () => clearTimeout(t);
  }, [step, still, total, level]); // eslint-disable-line react-hooks/exhaustive-deps

  const downloadCards = async () => {
    sfx.click();
    setBusy(true);
    try {
      await document.fonts.ready;
      download(await toPng(storyRef.current, { ...opts, width: 1080, height: 1920 }), `game-over-${un ? "undefeated" : `${total}-days`}-story.png`);
      download(await toPng(portraitRef.current, { ...opts, width: 1080, height: 1350 }), `game-over-${un ? "undefeated" : `${total}-days`}.png`);
      download(await toPng(linkRef.current, { ...opts, width: 1200, height: 627 }), "office-hi-scores.png");
      sfx.jackpot();
      toast.success("3 share cards saved");
    } catch {
      toast.error("Couldn't make the cards. Try again.");
    }
    setBusy(false);
  };

  const nativeShare = async () => {
    sfx.click();
    try {
      // Share straight from the tap with the pre-made file: iPhones refuse share() after a long wait.
      let file = cached.current?.total === total + level * 1e6 ? cached.current.file : null;
      if (!file) { setBusy(true); await mainCard(); file = cached.current.file; setBusy(false); }
      await navigator.share({ files: [file], title: "Days Before AI Takes Your Job", text: msg });
      return true;
    } catch (e) {
      setBusy(false);
      return e?.name === "AbortError";
    }
  };

  const extra = (
    <>
      {un ? <LevelBar level={level} /> : (
      <span className="pill !min-h-[48px] !px-3 sm:!px-4 !cursor-default hover:!transform-none !text-[14px] sm:!text-[15px] !gap-1.5 whitespace-nowrap" data-testid="powerups-hud-days">
        <span className="hidden min-[400px]:inline lp-hide">Continue?</span> <b className="text-[var(--accent)] font-body tnum text-[16px]"><CountUp value={total} testid="hud-days-counter" /></b> <span className="hidden sm:inline lp-hide">days</span>
      </span>)}
      <button className="pill !min-h-[48px] !px-0 w-12 sm:w-auto sm:!px-4 text-[15px] lp-icon" aria-label="Hi-scores" onClick={() => { sfx.click(); setScoresOpen(true); dialogue.react("hiscores"); }} data-testid="hud-hiscores-button">
        <Trophy size={16} /> <span className="hidden sm:inline lp-hide">Hi-scores</span>
      </button>
    </>
  );

  return (
    <Screen testid="powerups-screen" fit={step === "A"}>
      <TopBar testid="powerups-hud" extra={extra} />
      
      {step === "A" ? (
        <PowerUpStep result={result} powerUps={powerUps} picked={picked} setPicked={setPicked} total={total} onNext={() => setStep("B")} onFullScan={onFullScan} />
      ) : (
        <ShareStep result={result} level={level} hearts={picked.length} critter={critter} levelled={levelled} still={still} host={host} link={link} msg={msg} busy={busy || (canShareFiles() && !cardFile)} onDownload={downloadCards} canNative={canShareFiles()} onNativeShare={nativeShare} onTeam={onTeam} onBack={() => setStep("A")} onRestart={onRestart} />
      )}
      <HiScores open={scoresOpen} onOpenChange={setScoresOpen} rows={rows} title={team ? `Office hi-scores · ${team.name}` : "Longest survivors"} />
      <div aria-hidden="true" style={{ position: "fixed", left: -10000, top: 0, pointerEvents: "none" }}>
        <PortraitCard ref={portraitRef} level={level} r={result} host={host} levelled={levelled} still={still} hearts={picked.length} critter={critter} />
        <PortraitCard ref={storyRef} tall level={level} r={result} host={host} levelled={levelled} still={still} hearts={picked.length} critter={critter} />
        <LinkCard ref={linkRef} rows={rows} host={host} title={team ? team.name : "days left"} still={still} />
      </div>
    </Screen>
  );
}
