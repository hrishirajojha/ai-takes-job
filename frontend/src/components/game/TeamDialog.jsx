import { useState } from "react";
import { toast } from "sonner";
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
      toast.error("COULD NOT CREATE TEAM. TRY AGAIN.");
    }
    setBusy(false);
  };

  const link = team ? shareUrl(team.code) : "";
  const msg = team ? `Who in our team goes first when AI takes our jobs? Join ${team.name} and insert your resume: ${link}` : "";
  const copy = async () => {
    sfx.click();
    try { await navigator.clipboard.writeText(link); toast.success("LINK COPIED"); } catch { toast.error("COPY FAILED"); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="team-dialog" className="bg-black border-4 border-[#FFF1E8] rounded-none text-[#FFF1E8] max-w-[560px] w-[calc(100%-24px)] p-5 md:p-7 font-vt [&>button]:text-[#FFF1E8]">
        <DialogTitle className="font-ps text-[15px] md:text-[18px] text-[#00E436] leading-snug">2P: CHALLENGE YOUR TEAM</DialogTitle>
        <DialogDescription className="font-vt text-[24px] text-[#C2C3C7] leading-tight">
          Make a team code. Everyone who plays from your link joins the office hi-score table. We only keep initials, job title and days.
        </DialogDescription>
        {!team ? (
          <div className="flex flex-col gap-4 mt-2">
            <label htmlFor="team-name" className="text-[24px]">TEAM NAME (OPTIONAL)</label>
            <input
              id="team-name"
              data-testid="team-name-input"
              value={name}
              maxLength={20}
              onChange={(e) => setName(e.target.value)}
              placeholder="MARKETING 4TH FLOOR"
              className="h-[52px] bg-black border-4 border-[#FFEC27] text-[#FFEC27] px-3 text-[26px] outline-none uppercase"
            />
            <button data-testid="team-create-button" className="btn btn-g" onClick={create} disabled={busy}>
              {busy ? "CREATING..." : "CREATE TEAM CODE →"}
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4 mt-2" data-testid="team-created-panel">
            <div className="flex items-end justify-between gap-3 flex-wrap">
              <span className="text-[24px] text-[#C2C3C7]">{team.name}</span>
              <span className="font-ps text-[26px] text-[#FFEC27] glow-y" data-testid="team-code-display">{team.code}</span>
            </div>
            <div className="border-4 border-[#29ADFF] px-3 py-2 text-[22px] break-all text-[#29ADFF]" data-testid="team-link-display">{link}</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button className="btn btn-y" onClick={copy} data-testid="team-copy-link-button">COPY LINK</button>
              <a className="btn btn-g" data-testid="team-whatsapp-button" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(msg)}`} onClick={sfx.click}>WHATSAPP</a>
              <a className="btn btn-b" data-testid="team-linkedin-button" target="_blank" rel="noreferrer" href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(link)}`} onClick={sfx.click}>LINKEDIN</a>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
