import { useEffect } from "react";
import { RotateCcw } from "lucide-react";
import { Caption, Screen, TopBar, frame } from "./Ui";
import { desk } from "../../lib/desk3d";
import { sfx } from "../../lib/sound";

const useBot = (mode) => useEffect(() => {
  desk.setMode(mode); desk.hideItems(); desk.slump(false); frame("bot", 0, 0); desk.talk("bot");
  if (mode === "overload") desk.laugh(3);
  const t = setTimeout(() => desk.talk(null), 2000);
  return () => { clearTimeout(t); desk.setMode("idle"); };
}, [mode]);

const Card = ({ children }) => (
  <section className="glass lp-full pointer-events-auto rise mx-3 mb-[calc(env(safe-area-inset-bottom,0px)+12px)] md:mx-auto md:w-[480px] p-6 md:p-7 flex flex-col items-center gap-4 text-center">{children}</section>
);

export const NotResumeScreen = ({ message, notJob, reason, onRetry, onBack }) => {
  useBot("idle");
  const title = message ? "Something went sideways." : notJob ? "That's not a job." : "That's not a resume.";
  return (
    <Screen testid="not-resume-screen">
      <TopBar testid="error-hud" />
      <Caption who="The AI" text={message ? "I'm in a meeting. Try again in a moment." : notJob ? "Nice try. Type a real job." : "Insert a real coin."} testid="error-caption" />
      <div className="flex-1" />
      <Card>
        <h1 className="font-fred font-bold text-[30px] md:text-[34px] text-[var(--accent)] leading-tight" data-testid="not-resume-title">{title}</h1>
        <p className="text-[17px] text-[var(--muted)]" data-testid="not-resume-subtitle">{reason === "no_text" && !message ? "I can't read scanned or image-only PDFs. Try a text PDF, or just type your job title." : message === "HTTP_413" ? "That file is over 8MB. Try a smaller PDF." : message === "RATE_LIMIT" ? "Too many scans from here. Grab a coffee and try again in a minute." : message ? "Your scan hit a snag. Nothing you typed was lost." : notJob ? "The robot couldn't find that job anywhere. Try a real job title." : "Insert a real coin."}</p>
        {message && <span className="text-[14px] sm:text-[15px] text-[var(--muted)] opacity-80 tnum" data-testid="error-code">code: {message}</span>}
        <div className="flex gap-3 flex-wrap justify-center">
          {onBack && <button className="pill" onClick={() => { sfx.click(); onBack(); }} data-testid="error-back-button">Start over</button>}
          <button className="pill pill-primary" onClick={() => { sfx.click(); onRetry(); }} data-testid="retry-button"><RotateCcw size={16} /> Try again</button>
        </div>
      </Card>
    </Screen>
  );
};

export const OverloadScreen = ({ onRetry }) => {
  useBot("overload");
  return (
    <Screen testid="overload-screen">
      <TopBar testid="overload-hud" />
      <Caption who="The AI" text="Error 0x30: too many status updates." testid="overload-caption" />
      <div className="flex-1" />
      <Card>
        <h1 className="font-fred font-bold text-[32px] md:text-[38px] text-[#FF7FB0]" data-testid="overload-title">System overload</h1>
        <p className="text-[17px] text-[var(--muted)]">The AI ate every task so fast it crashed. Under 30 days. Even robots need a long weekend.</p>
        <button className="pill pill-primary" onClick={() => { sfx.click(); onRetry(); }} data-testid="overload-retry-button"><RotateCcw size={16} /> Reboot</button>
      </Card>
    </Screen>
  );
};
