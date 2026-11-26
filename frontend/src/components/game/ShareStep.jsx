import { useEffect, useState } from "react";
import { ArrowLeft, Download, Linkedin, MessageCircle, RotateCcw, Share2, Users } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "../ui/sheet";
import { PortraitCard } from "./ShareCards";
import { Caption, frame } from "./Ui";
import { desk } from "../../lib/desk3d";
import { sfx } from "../../lib/sound";

export const ShareStep = ({ result, levelled, still, host, link, msg, busy, onDownload, onTeam, onBack, onRestart }) => {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    desk.hideItems(true); desk.setHandlers({ onTap: null, onItem: null });
    frame("wide", 0.35, 0.62); desk.talk("bot");
    const t = setTimeout(() => desk.talk(null), 1500);
    return () => clearTimeout(t);
  }, []);
  const opt = "pill w-full min-h-[56px] justify-start";
  return (
    <>
      <Caption who={result.replacement_name} text="Go on. Tell the office." testid="share-caption" />
      <div className="flex-1 min-h-[30vh]" />
      <section className="glass pointer-events-auto rise mx-3 mb-4 md:mx-auto md:w-[720px] p-5 md:p-7 flex flex-col sm:flex-row items-center gap-6" data-testid="share-step">
        <div className="overflow-hidden rounded-[18px] shrink-0 shadow-[0_18px_40px_-16px_rgba(0,0,0,.8)]" style={{ width: 216, height: 270 }} data-testid="portrait-card-preview">
          <div style={{ transform: "scale(0.2)", transformOrigin: "top left" }}><PortraitCard r={result} host={host} levelled={levelled} still={still} /></div>
        </div>
        <div className="flex flex-col gap-4 flex-1 w-full">
          <h2 className="font-fred font-semibold text-[24px] md:text-[26px]">Show the office</h2>
          <p className="text-[16px] text-[var(--muted)]">Your card is ready. Who in your team goes first?</p>
          <button className="pill pill-primary min-h-[58px] text-[19px]" onClick={() => { sfx.click(); setOpen(true); }} data-testid="share-my-game-over-button">
            <Share2 size={20} /> Share my game over
          </button>
          <div className="flex flex-wrap gap-3">
            <button className="pill" onClick={() => { sfx.click(); onBack(); }} data-testid="share-back-button"><ArrowLeft size={16} /> Back</button>
            <button className="pill" onClick={() => { sfx.click(); onRestart(); }} data-testid="play-again-button"><RotateCcw size={16} /> Play again</button>
          </div>
          <span className="text-[13px] text-[var(--muted)]">For entertainment. Not career advice.</span>
        </div>
      </section>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="glass !rounded-b-none !rounded-t-[28px] !border-x-0 !border-b-0 text-[var(--fg)] p-5 md:p-8 [&>button]:text-[var(--fg)] [&>button]:w-11 [&>button]:h-11 [&>button]:flex [&>button]:items-center [&>button]:justify-center" data-testid="share-sheet">
          <SheetTitle className="font-fred font-semibold text-[22px] text-[var(--fg)]">Share my game over</SheetTitle>
          <SheetDescription className="text-[15px] text-[var(--muted)]">Pick where it goes.</SheetDescription>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 max-w-[720px] mx-auto">
            <a className={opt} target="_blank" rel="noreferrer" data-testid="share-linkedin-button" onClick={sfx.click} href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(link)}`}><Linkedin size={18} /> LinkedIn</a>
            <a className={opt} target="_blank" rel="noreferrer" data-testid="share-whatsapp-button" onClick={sfx.click} href={`https://wa.me/?text=${encodeURIComponent(msg)}`}><MessageCircle size={18} /> WhatsApp</a>
            <button className={`${opt} pill-primary`} onClick={onDownload} disabled={busy} data-testid="share-download-button"><Download size={18} /> {busy ? "Saving…" : "Download card"}</button>
            <button className={`${opt} pill-mint`} onClick={() => { sfx.click(); setOpen(false); onTeam(); }} data-testid="share-challenge-team-button"><Users size={18} /> Challenge your team</button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
};
