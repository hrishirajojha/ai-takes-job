import { useEffect, useState } from "react";
import { ArrowLeft, Download, Linkedin, MessageCircle, Loader2, RotateCcw, Share2, Users } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "../ui/sheet";
import { PortraitCard } from "./ShareCards";
import { Caption, frame } from "./Ui";
import { desk } from "../../lib/desk3d";
import { sfx } from "../../lib/sound";
import { dialogue, useLine } from "../../lib/dialogue";
import { music } from "../../lib/music";
import { HISCORES, SHARE, SHARED } from "../../lib/lines";

export const ShareStep = ({ result, level = 1, hearts = 0, critter = null, levelled, still, host, link, msg, busy, onDownload, canNative, onNativeShare, onTeam, onBack, onRestart }) => {
  const [open, setOpen] = useState(false);
  const line = useLine();
  const shared = () => dialogue.react("shared");
  useEffect(() => {
    desk.hideItems(true); desk.setHandlers({ onTap: null, onItem: null });
    frame("wide", 0.35, 0.62); music.setMode("calm");
    dialogue.screen("share", { intro: result.unemployed ? [["bot", "Go on. Show *everyone.*", { gag: "happy" }]] : [["tool", "Go on. Tell the *office.*", { gag: "highfive" }]], idle: SHARE, toolName: result.tools?.[0]?.name || result.replacement_name, reactions: { shared: SHARED, hiscores: HISCORES } });
    return () => dialogue.stop("share");
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const opt = "pill w-full min-h-[56px] justify-start";
  const pw = window.innerWidth < 560 || window.innerHeight < 500 ? 96 : 216;
  return (
    <>
      <Caption line={line} fallback="Go on. Tell the office." testid="share-caption" />
      <div className="flex-1 min-h-[30%] lp-hide" />
      <section className="glass lp-full pointer-events-auto rise mx-3 mb-[calc(env(safe-area-inset-bottom,0px)+12px)] md:mx-auto md:w-[720px] p-4 md:p-7 flex flex-row items-center gap-4 md:gap-6" data-testid="share-step">
        <div className="overflow-hidden rounded-[18px] shrink-0 shadow-[0_18px_40px_-16px_rgba(0,0,0,.8)]" style={{ width: pw, height: pw * 1.25 }} data-testid="portrait-card-preview">
          <div style={{ transform: `scale(${pw / 1080})`, transformOrigin: "top left" }}><PortraitCard r={result} level={level} host={host} levelled={levelled} still={still} hearts={hearts} critter={critter} /></div>
        </div>
        <div className="flex flex-col gap-3 flex-1 min-w-0">
          <h2 className="font-fred text-[18px] md:text-[26px] whitespace-nowrap lp-small">Show the office</h2>
          <p className="text-[14px] md:text-[16px] font-body text-[var(--muted)] hidden min-[400px]:block lp-hide">Your card is ready. Who in your team goes first?</p>
          <button className="pill pill-primary min-h-[52px] !whitespace-normal leading-tight !px-4 !text-[15px] md:!text-[17px] disabled:opacity-70" disabled={busy && canNative} onClick={async () => { document.body.style.pointerEvents = ""; if (canNative) { shared(); if (await onNativeShare()) return; } sfx.click(); setOpen(true); }} data-testid="share-my-game-over-button">
            {busy ? <Loader2 size={20} className="animate-spin" /> : <Share2 size={20} />} {busy ? "Making card…" : <><span className="min-[400px]:hidden">Share</span><span className="hidden min-[400px]:inline">{result.unemployed ? "Share my card" : "Share my game over"}</span></>}
          </button>
          <div className="flex gap-2">
            <button className="pill !px-0 w-12 md:w-auto md:!px-5 lp-icon" aria-label="Back" onClick={() => { sfx.click(); onBack(); }} data-testid="share-back-button"><ArrowLeft size={16} /> <span className="hidden md:inline lp-hide">Back</span></button>
            <button className="pill flex-1 md:flex-none !px-3 !text-[14px] md:!text-[15px] lp-tight" onClick={() => { sfx.click(); onRestart(); }} data-testid="play-again-button"><RotateCcw size={16} /> Play again</button>
          </div>
          <span className="text-[14px] sm:text-[15px] text-[var(--muted)] lp-hide font-body">For entertainment. Not career advice.</span>
        </div>
      </section>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="glass !rounded-b-none !rounded-t-[28px] !border-x-0 !border-b-0 text-[var(--fg)] p-5 md:p-8 [&>button]:text-[var(--fg)] [&>button]:w-11 [&>button]:h-11 [&>button]:flex [&>button]:items-center [&>button]:justify-center" data-testid="share-sheet">
          <SheetTitle className="font-fred font-semibold text-[22px] text-[var(--fg)]">Share my game over</SheetTitle>
          <SheetDescription className="text-[15px] text-[var(--muted)]">Pick where it goes.</SheetDescription>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 max-w-[720px] mx-auto">
            <a className={opt} target="_blank" rel="noreferrer" data-testid="share-linkedin-button" onClick={() => { sfx.click(); shared(); }} href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(link)}`}><Linkedin size={18} /> LinkedIn</a>
            <a className={opt} target="_blank" rel="noreferrer" data-testid="share-whatsapp-button" onClick={() => { sfx.click(); shared(); }} href={`https://wa.me/?text=${encodeURIComponent(msg)}`}><MessageCircle size={18} /> WhatsApp</a>
            <button className={`${opt} pill-primary`} onClick={() => { shared(); onDownload(); }} disabled={busy} data-testid="share-download-button"><Download size={18} /> {busy ? "Saving…" : "Download image"}</button>
            <button className={`${opt} pill-mint`} onClick={() => { sfx.click(); setOpen(false); onTeam(); }} data-testid="share-challenge-team-button"><Users size={18} /> Challenge your team</button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
};
