import { useEffect, useState } from "react";
import { sfx } from "../../lib/sound";

export const SlotNumber = ({ target, run, onLand, instant }) => {
  const [n, setN] = useState(instant ? target : null);

  useEffect(() => {
    if (!run) return;
    if (instant) { setN(target); onLand(); return; }
    const digits = String(target).length;
    const max = 10 ** digits;
    const id = setInterval(() => { setN(Math.floor(Math.random() * (max - 10 ** (digits - 1))) + 10 ** (digits - 1)); sfx.tick(); }, 55);
    const t = setTimeout(() => { clearInterval(id); setN(target); onLand(); }, 1500);
    return () => { clearInterval(id); clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);

  return (
    <span
      data-testid="days-countdown-number"
      className="font-ps leading-none text-[#FFEC27] glow-y tabular-nums"
      style={{ fontSize: "clamp(50px, 14.5vw, 104px)", textShadow: "6px 6px 0 #AB5236" }}
    >
      {n ?? "----"}
    </span>
  );
};
