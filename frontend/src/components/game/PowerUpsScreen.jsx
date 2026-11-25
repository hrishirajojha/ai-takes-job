import { useRef, useState } from "react";
import { toPng } from "html-to-image";
import { toast } from "sonner";
import { Frame, Hud } from "./Crt";
import { Reticle } from "./Sprites";
import { PowerUpMenu } from "./PowerUpMenu";
import { PortraitCard, LinkCard } from "./ShareCards";
import { ScoreTable } from "./Leaderboard";
import { appHost, buildRows, padScores, shareUrl } from "../../lib/api";
import { sfx } from "../../lib/sound";

const download = (url, name) => {
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
};

const SafeHuman = ({ skills }) => (
  <div className="flex flex-col gap-4" data-testid="safe-human-section">
    <span className="font-ps text-[13px] md:text-[14px] text-[#00E436]">SKILLS AI CAN'T EAT (YET)</span>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-5 pt-3">
      {skills.map((s, i) => (
        <Reticle key={i} color="#00E436" label="SAFE: HUMAN" testid={`safe-human-reticle-${i}`} className="pt-6">
          <span className="text-[26px] leading-[1.1] block">{s}.</span>
          <span className="text-[22px] text-[#00E436] block mt-1">AI still can't.</span>
        </Reticle>
      ))}
    </div>
  </div>
);

export default function PowerUpsScreen({ result, team, globalScores, onTeam, onRestart }) {
  const portraitRef = useRef(null);
  const linkRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const host = appHost();
  const me = { score_id: result.score_id, initials: result.initials, job_title: result.job_title, days: result.days };
  const rows = team ? buildRows(team.scores, me) : buildRows(padScores(globalScores, 4), me);
  const link = shareUrl(team?.code);
  const msg = `GAME OVER. CONTINUE? ${result.days} DAYS before ${result.replacement_name} takes my job as ${result.job_title}. Can you last longer? ${link}`;

  const downloadCards = async () => {
    sfx.click();
    setBusy(true);
    try {
      await document.fonts.ready;
      const opts = { pixelRatio: 1, cacheBust: true };
      const a = await toPng(portraitRef.current, { ...opts, width: 1080, height: 1350 });
      download(a, `game-over-${result.days}-days.png`);
      const b = await toPng(linkRef.current, { ...opts, width: 1200, height: 627 });
      download(b, `office-hi-scores.png`);
      sfx.jackpot();
      toast.success("2 SHARE CARDS SAVED");
    } catch {
      toast.error("COULD NOT MAKE THE CARDS. TRY AGAIN.");
    }
    setBusy(false);
  };

  return (
    <Frame tint="crt-green" testid="powerups-screen">
      <div className="relative z-10 px-4 py-5 md:px-10 md:py-7 flex flex-col gap-6 md:gap-8">
        <Hud testid="powerups-hud" items={[["1UP", result.initials], [null, "STAGE 5 — SURVIVAL KIT"], ["CONTINUE?", `${result.days} DAYS`]]} />
        <PowerUpMenu powerUps={result.power_ups} />
        <SafeHuman skills={result.human_skills} />

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1fr] gap-6" data-testid="share-section">
          <div className="panel p-4 md:p-5 flex flex-col gap-4">
            <span className="font-ps text-[13px] md:text-[14px] text-[#FFEC27]">SHARE YOUR GAME OVER</span>
            <div className="grid grid-cols-2 gap-3">
              <a className="btn btn-b" target="_blank" rel="noreferrer" data-testid="share-linkedin-button" onClick={sfx.click} href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(link)}`}>LINKEDIN</a>
              <a className="btn btn-g" target="_blank" rel="noreferrer" data-testid="share-whatsapp-button" onClick={sfx.click} href={`https://wa.me/?text=${encodeURIComponent(msg)}`}>WHATSAPP</a>
              <button className="btn btn-y" onClick={downloadCards} disabled={busy} data-testid="share-download-button">{busy ? "SAVING..." : "DOWNLOAD"}</button>
              <button className="btn btn-r" onClick={() => { sfx.click(); onTeam(); }} data-testid="share-challenge-team-button">2P: CHALLENGE TEAM</button>
            </div>
            <div className="flex gap-4 items-start">
              <div className="shrink-0 overflow-hidden border-2 border-[#2A2A35]" style={{ width: 135, height: 169 }} data-testid="portrait-card-preview">
                <div style={{ transform: "scale(0.125)", transformOrigin: "top left" }}><PortraitCard r={result} host={host} /></div>
              </div>
              <span className="text-[22px] text-[#C2C3C7] leading-tight">DOWNLOAD saves a 1080×1350 card for Instagram / LinkedIn and a 1200×627 office hi-score card.</span>
            </div>
          </div>
          <div className="panel p-4 md:p-5 flex flex-col gap-4" data-testid="office-hiscores-panel">
            <div className="flex justify-between items-center gap-3 flex-wrap">
              <span className="font-ps text-[13px] md:text-[14px] text-[#29ADFF]">{team ? "OFFICE HI-SCORES" : "LONGEST SURVIVORS"}</span>
              {team && <span className="text-[22px] text-[#C2C3C7]" data-testid="team-name-label">{team.name} · {team.code}</span>}
            </div>
            <ScoreTable rows={rows} testid="result-leaderboard" />
            {!team && <span className="text-[22px] text-[#C2C3C7]">Make a team code to see who in your office goes first.</span>}
          </div>
        </div>

        <div className="flex flex-wrap justify-between items-center gap-4 pb-16 md:pb-2">
          <button className="btn btn-w" onClick={() => { sfx.click(); onRestart(); }} data-testid="play-again-button">INSERT ANOTHER COIN</button>
          <span className="text-[22px] text-[#C2C3C7]">For entertainment. Not career advice.</span>
        </div>
      </div>

      <div aria-hidden="true" style={{ position: "fixed", left: -10000, top: 0, pointerEvents: "none" }}>
        <PortraitCard ref={portraitRef} r={result} host={host} />
        <LinkCard ref={linkRef} rows={rows} host={host} title={team ? team.name : "days left"} />
      </div>
    </Frame>
  );
}
