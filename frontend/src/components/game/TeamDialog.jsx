import { useState } from "react";
import { toast } from "sonner";
import { ArrowRight, Copy, Linkedin, MessageCircle } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "../ui/dialog";
import { createTeam, shareUrl } from "../../lib/api";
import { sfx } from "../../lib/sound";

export const TeamDialog = ({ open, onOpenChange, team, onCreated }) => {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const create = async () => {
    sfx.click();
    setBusy(true);
    try {
      const t = await createTeam(name);
      await onCreated(t);
      sfx.coin();
    } catch {
      toast.error("Couldn't create the team. Try again.");
    }
    setBusy(false);
  };

  const link = team ? shareUrl(team.code) : "";
  const msg = team ? `Who in our team goes first when AI takes our jobs? Join ${team.name} and find out: ${link}` : "";
  const copy = async () => {
    sfx.click();
    try { await navigator.clipboard.writeText(link); toast.success("Link copied"); } catch { toast.error("Copy failed"); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="team-dialog" className="glass !rounded-[28px] text-[var(--fg)] max-w-[560px] w-[calc(100%-24px)] p-5 md:p-7 [&>button]:text-[var(--fg)]">
        <DialogTitle className="font-fred font-semibold text-[24px]">Challenge your team</DialogTitle>
        <DialogDescription className="text-[16px] text-[var(--muted)]">
          Make a team code. Everyone who plays from your link joins your office hi-score table. We only keep initials, job title and days.
        </DialogDescription>
        {!team ? (
          <div className="flex flex-col gap-3 mt-2">
            <label htmlFor="team-name" className="text-[15px] text-[var(--muted)]">Team name (optional)</label>
            <input id="team-name" data-testid="team-name-input" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} placeholder="Marketing, 4th floor" className="field" />
            <button data-testid="team-create-button" className="pill pill-mint" onClick={create} disabled={busy}>
              {busy ? "Creating…" : <>Create team code <ArrowRight size={18} /></>}
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4 mt-2" data-testid="team-created-panel">
            <div className="flex items-end justify-between gap-3 flex-wrap">
              <span className="text-[16px] text-[var(--muted)]">{team.name}</span>
              <span className="font-fred font-bold text-[34px] text-[var(--accent)] tracking-wider" data-testid="team-code-display">{team.code}</span>
            </div>
            <div className="rounded-[16px] bg-[rgba(255,244,234,.06)] px-4 py-3 text-[14px] break-all text-[var(--cyan)]" data-testid="team-link-display">{link}</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button className="pill pill-primary" onClick={copy} data-testid="team-copy-link-button"><Copy size={16} /> Copy link</button>
              <a className="pill" data-testid="team-whatsapp-button" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(msg)}`} onClick={sfx.click}><MessageCircle size={16} /> WhatsApp</a>
              <a className="pill" data-testid="team-linkedin-button" target="_blank" rel="noreferrer" href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(link)}`} onClick={sfx.click}><Linkedin size={16} /> LinkedIn</a>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
