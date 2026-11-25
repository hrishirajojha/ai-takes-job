import { useState } from "react";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "../ui/sheet";
import { PortraitCard } from "./ShareCards";
import { sfx } from "../../lib/sound";

export const ShareStep = ({ result, levelled, host, link, msg, busy, onDownload, onTeam, onBack, onRestart }) => {
  const [open, setOpen] = useState(false);
  const opt = "btn w-full min-h-[60px]";
  return (
    <div className="flex flex-col items-center gap-7 md:gap-8" data-testid="share-step">
      <h2 className="font-ps text-[18px] md:text-[26px] text-[#FFEC27] glow-y text-center">SHOW THE OFFICE</h2>
      <div className="overflow-hidden" style={{ width: 270, height: 338, boxShadow: "0 0 0 4px #2A2A35, 8px 8px 0 4px #1D2B53" }} data-testid="portrait-card-preview">
        <div style={{ transform: "scale(0.25)", transformOrigin: "top left" }}><PortraitCard r={result} host={host} levelled={levelled} /></div>
      </div>
      <button className="btn btn-y w-full max-w-[520px] min-h-[64px] md:text-[16px]" onClick={() => { sfx.click(); setOpen(true); }} data-testid="share-my-game-over-button">
        SHARE MY GAME OVER
      </button>
      <div className="flex flex-wrap justify-center gap-4">
        <button className="btn btn-w" onClick={() => { sfx.click(); onBack(); }} data-testid="share-back-button">◀ BACK</button>
        <button className="btn btn-w" onClick={() => { sfx.click(); onRestart(); }} data-testid="play-again-button">INSERT ANOTHER COIN</button>
      </div>
      <span className="text-[22px] text-[#C2C3C7]">For entertainment. Not career advice.</span>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="!animate-none bg-black border-t-4 border-[#FFEC27] text-[#FFF1E8] p-5 md:p-8 [&>button]:text-[#FFF1E8] [&>button]:w-11 [&>button]:h-11 [&>button]:flex [&>button]:items-center [&>button]:justify-center" data-testid="share-sheet">
          <SheetTitle className="font-ps text-[14px] md:text-[16px] text-[#FFEC27]">SHARE MY GAME OVER</SheetTitle>
          <SheetDescription className="font-vt text-[22px] text-[#C2C3C7]">Pick a slot.</SheetDescription>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 max-w-[760px] mx-auto">
            <a className={`${opt} btn-b`} target="_blank" rel="noreferrer" data-testid="share-linkedin-button" onClick={sfx.click} href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(link)}`}>LINKEDIN</a>
            <a className={`${opt} btn-g`} target="_blank" rel="noreferrer" data-testid="share-whatsapp-button" onClick={sfx.click} href={`https://wa.me/?text=${encodeURIComponent(msg)}`}>WHATSAPP</a>
            <button className={`${opt} btn-y`} onClick={onDownload} disabled={busy} data-testid="share-download-button">{busy ? "SAVING..." : "DOWNLOAD CARD"}</button>
            <button className={`${opt} btn-r`} onClick={() => { sfx.click(); setOpen(false); onTeam(); }} data-testid="share-challenge-team-button">2P: CHALLENGE TEAM</button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
};
