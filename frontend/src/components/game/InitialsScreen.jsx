import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronDown, ChevronUp } from "lucide-react";
import { Caption, Screen, TopBar, frame } from "./Ui";
import { desk } from "../../lib/desk3d";
import { sfx } from "../../lib/sound";
import { dialogue, useLine } from "../../lib/dialogue";
import { INITIALS } from "../../lib/lines";

const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

const Arrow = ({ up, onClick, testid }) => (
  <button onClick={onClick} data-testid={testid} aria-label={up ? "Next letter" : "Previous letter"} className="ring-focus w-16 h-12 rounded-full bg-[rgba(255,244,234,.06)] flex items-center justify-center text-[var(--muted)] hover:text-[var(--accent)]">
    {up ? <ChevronUp size={26} /> : <ChevronDown size={26} />}
  </button>
);

export default function InitialsScreen({ initial = "YOU", onDone, onBack }) {
  const [l, setL] = useState(initial === "YOU" ? ["", "", ""] : initial.split(""));
  const refs = [useRef(null), useRef(null), useRef(null)];
  const line = useLine();

  useEffect(() => {
    desk.setMode("idle"); frame("bot", 0, 0);
    setTimeout(() => refs[0].current?.focus(), 60);
    dialogue.screen("initials", { intro: [["bot", "What should I call you? Three letters, for the hi-score table."]], idle: INITIALS });
    return () => dialogue.stop();
  }, []);

  const bump = (i, d) => { sfx.tick(); setL((x) => x.map((c, j) => (j !== i ? c : c ? A[(A.indexOf(c) + d + 26) % 26] : A[d > 0 ? 0 : 25]))); };
  const type = (i, v) => {
    const c = String(v || "").toUpperCase().replace(/[^A-Z]/g, "").slice(-1);
    if (!c) return;
    sfx.click();
    setL((x) => x.map((ch, j) => (j === i ? c : ch)));
    if (i < 2) refs[i + 1].current?.focus();
  };
  const done = () => { sfx.coin(); onDone(l.map((c, i) => c || "YOU"[i]).join("")); };
  const key = (i, e) => {
    if (e.key === "ArrowUp") { e.preventDefault(); bump(i, 1); }
    if (e.key === "ArrowDown") { e.preventDefault(); bump(i, -1); }
    if (e.key === "ArrowRight" && i < 2) refs[i + 1].current?.focus();
    if (e.key === "ArrowLeft" && i > 0) refs[i - 1].current?.focus();
    if (e.key === "Enter") done();
    if (e.key === "Backspace") {
      e.preventDefault();
      if (l[i]) setL((x) => x.map((c, j) => (j === i ? "" : c)));
      else if (i > 0) { setL((x) => x.map((c, j) => (j === i - 1 ? "" : c))); refs[i - 1].current?.focus(); }
    }
  };

  return (
    <Screen testid="initials-screen">
      <TopBar testid="initials-hud" />
      <Caption who={line?.name || "The AI"} text={line?.text || "What should I call you? Three letters, for the hi-score table."} testid="initials-caption" />
      <div className="flex-1 min-h-0" />
      <section className="glass lp-full pointer-events-auto rise mx-3 mb-[calc(env(safe-area-inset-bottom,0px)+12px)] md:mx-auto md:w-[480px] p-4 md:p-7 flex flex-col items-center gap-3">
        <h1 className="font-fred font-semibold text-[20px] md:text-[24px] lp-hide">Enter your initials</h1>
        <div className="flex gap-3 md:gap-4" data-testid="initials-slots">
          {l.map((c, i) => (
            <div key={i} className="flex flex-col items-center">
              <Arrow up onClick={() => bump(i, 1)} testid={`initials-up-${i}`} />
              <input
                ref={refs[i]}
                data-testid={`initials-slot-${i}`}
                aria-label={`Initial ${i + 1}`}
                value={c}
                placeholder={"YOU"[i]}
                onChange={(e) => type(i, e.nativeEvent.data || e.target.value.replace(c, ""))}
                onClick={(e) => e.target.select()}
                onKeyDown={(e) => key(i, e)}
                onFocus={(e) => e.target.select()}
                inputMode="text"
                autoCapitalize="characters"
                className="font-fred font-bold w-[78px] h-[76px] md:w-[88px] md:h-[100px] text-center text-[44px] rounded-[22px] bg-[rgba(255,244,234,.07)] text-[var(--fg)] outline-none border-2 border-transparent focus:border-[var(--accent)] caret-transparent placeholder:text-[rgba(255,244,234,.28)]"
              />
              <Arrow onClick={() => bump(i, -1)} testid={`initials-down-${i}`} />
            </div>
          ))}
        </div>
        <div className="flex gap-3 w-full">
          <button className="pill" onClick={() => { sfx.click(); onBack(); }} data-testid="initials-back-button"><ArrowLeft size={18} /> Back</button>
          <button className="pill pill-primary flex-1 !px-4" onClick={done} data-testid="initials-ok-button">That's me <ArrowRight size={18} /></button>
        </div>
      </section>
    </Screen>
  );
}
