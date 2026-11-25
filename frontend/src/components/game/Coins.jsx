import { useEffect, useState } from "react";
import { Coin } from "./Sprites";
import { sfx } from "../../lib/sound";

const DUR = 950;

export const FlyingCoins = ({ words, getPath, onDone, run }) => {
  const [c, setC] = useState(null);
  const [nom, setNom] = useState(null);

  useEffect(() => {
    if (!run) return;
    let raf, timer, alive = true;
    const path = getPath();
    if (!path) { onDone(); return; }
    const { p0, p1, p2 } = path;
    const fly = (i) => {
      const start = performance.now();
      const frame = (now) => {
        if (!alive) return;
        const t = Math.min(1, (now - start) / DUR);
        const u = 1 - t;
        setC({ i, x: u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], y: u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1], s: 1 - t * 0.45 });
        if (t < 1) { raf = requestAnimationFrame(frame); return; }
        sfx.nom();
        setNom({ i, x: p2[0], y: p2[1] });
        setC(null);
        timer = setTimeout(() => { setNom(null); if (i + 1 < words.length) fly(i + 1); else onDone(); }, 260);
      };
      raf = requestAnimationFrame(frame);
    };
    timer = setTimeout(() => fly(0), 500);
    return () => { alive = false; cancelAnimationFrame(raf); clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);

  return (
    <>
      {c && (
        <div className="absolute z-20 flex flex-col items-center gap-1 pointer-events-none" style={{ left: c.x, top: c.y, transform: `translate(-50%, -70%) scale(${c.s})` }} data-testid={`flying-coin-${c.i}`}>
          <span className="text-[22px] leading-none text-[#FFEC27] bg-black px-1.5 py-0.5 whitespace-nowrap">{words[c.i]}</span>
          <Coin size={32} className="bob" />
        </div>
      )}
      {nom && (
        <span className="absolute z-20 font-ps text-[13px] text-black bg-[#FFEC27] px-1.5 py-1" style={{ left: nom.x, top: nom.y, transform: "translate(-50%, -160%)" }} data-testid="nom-pop">NOM</span>
      )}
    </>
  );
};
