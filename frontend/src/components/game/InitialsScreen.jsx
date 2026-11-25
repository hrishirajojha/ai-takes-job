import { useRef, useState } from "react";
import { Frame, Hud } from "./Crt";
import { Worker } from "./Sprites";
import { sfx } from "../../lib/sound";

const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

const Arrow = ({ up, onClick, testid }) => (
  <button onClick={onClick} data-testid={testid} aria-label={up ? "Next letter" : "Previous letter"} className="w-14 h-11 flex items-center justify-center text-[#FFEC27] hover:text-[#FFA300]">
    <svg width="20" height="12" viewBox="0 0 5 3" shapeRendering="crispEdges" aria-hidden="true">
      <path d={up ? "M2 0h1v1h1v1h1v1h-5v-1h1v-1h1z" : "M0 0h5v1h-1v1h-1v1h-1v-1h-1v-1h-1z"} fill="currentColor" />
    </svg>
  </button>
);

export default function InitialsScreen({ initial = "YOU", onDone, onBack }) {
  const [l, setL] = useState(initial.split(""));
  const refs = [useRef(null), useRef(null), useRef(null)];

  const bump = (i, d) => { sfx.tick(); setL((x) => x.map((c, j) => (j === i ? A[(A.indexOf(c) + d + 26) % 26] : c))); };
  const type = (i, v) => {
    const c = String(v || "").toUpperCase().replace(/[^A-Z]/g, "").slice(-1);
    if (!c) return;
    sfx.click();
    setL((x) => x.map((ch, j) => (j === i ? c : ch)));
    if (i < 2) refs[i + 1].current?.focus();
  };
  const done = () => { sfx.coin(); onDone(l.join("")); };
  const key = (i, e) => {
    if (e.key === "ArrowUp") { e.preventDefault(); bump(i, 1); }
    if (e.key === "ArrowDown") { e.preventDefault(); bump(i, -1); }
    if (e.key === "ArrowRight" && i < 2) refs[i + 1].current?.focus();
    if (e.key === "ArrowLeft" && i > 0) refs[i - 1].current?.focus();
    if (e.key === "Enter") done();
  };

  return (
    <Frame testid="initials-screen">
      <div className="relative z-10 px-4 py-5 md:px-12 md:py-8 flex flex-col items-center gap-8 md:gap-10">
        <div className="self-stretch"><Hud testid="initials-hud" items={[["1UP", "------"], [null, "NAME ENTRY"], ["CREDIT", "01"]]} /></div>
        <h1 className="font-ps text-[18px] md:text-[28px] text-[#FFEC27] glow-y text-center blink mt-4">ENTER YOUR INITIALS</h1>
        <div className="flex gap-4 md:gap-6" data-testid="initials-slots">
          {l.map((c, i) => (
            <div key={i} className="flex flex-col items-center gap-1">
              <Arrow up onClick={() => bump(i, 1)} testid={`initials-up-${i}`} />
              <input
                ref={refs[i]}
                data-testid={`initials-slot-${i}`}
                aria-label={`Initial ${i + 1}`}
                value={c}
                onChange={(e) => type(i, e.nativeEvent.data || e.target.value.replace(c, ""))}
                onClick={(e) => e.target.select()}
                onKeyDown={(e) => key(i, e)}
                onFocus={(e) => e.target.select()}
                inputMode="text"
                autoCapitalize="characters"
                className="font-ps w-[76px] h-[92px] md:w-[96px] md:h-[112px] text-center text-[44px] md:text-[56px] bg-[#1D2B53] text-[#FFEC27] outline-none border-b-[6px] border-[#1D2B53] focus:border-[#FFEC27] caret-transparent"
              />
              <Arrow onClick={() => bump(i, -1)} testid={`initials-down-${i}`} />
            </div>
          ))}
        </div>
        <Worker size={60} />
        <button className="btn btn-y min-w-[200px]" onClick={done} data-testid="initials-ok-button">OK ▶</button>
        <button className="btn btn-w" onClick={() => { sfx.click(); onBack(); }} data-testid="initials-back-button">◀ BACK</button>
      </div>
    </Frame>
  );
}
