import { WORKER, WORKER_COL, BOSS, BOSS_COL, HEART, COIN, COIN_COL } from "../../lib/sprites";

const Pix = ({ data, colors, vb, w, h, className, style }) => (
  <svg width={w} height={h} viewBox={vb} shapeRendering="crispEdges" aria-hidden="true" className={className} style={style}>
    {Object.keys(data).map((k) => <path key={k} d={data[k]} fill={colors[k]} />)}
  </svg>
);

export const Worker = ({ size = 84, ...p }) => <Pix data={WORKER} colors={WORKER_COL} vb="0 0 12 16" w={size} h={(size * 16) / 12} {...p} />;
export const Boss = ({ size = 256, ...p }) => <Pix data={BOSS} colors={BOSS_COL} vb="0 0 16 16" w={size} h={size} {...p} />;
export const Coin = ({ size = 36, ...p }) => <Pix data={COIN} colors={COIN_COL} vb="0 0 8 8" w={size} h={size} {...p} />;
export const Heart = ({ size = 28, on = true, ...p }) => (
  <Pix data={HEART} colors={{ R: on ? "#FF004D" : "#3A3A46" }} vb="0 0 7 6" w={size} h={(size * 6) / 7} {...p} />
);

export const Hearts = ({ filled, size = 28, testid }) => (
  <div className="flex gap-1.5" data-testid={testid}>
    {[0, 1, 2].map((i) => <Heart key={i} size={size} on={i < filled} />)}
  </div>
);

export const Cursor = ({ className = "" }) => (
  <svg width="12" height="14" viewBox="0 0 6 7" shapeRendering="crispEdges" aria-hidden="true" className={className}>
    <path d="M0 0h2v1h2v1h2v3h-2v1h-2v1h-2z" fill="currentColor" />
  </svg>
);

export const Reticle = ({ color, label, children, className = "", labelBlink = false, testid }) => (
  <div className={`relative p-3 ${className}`} data-testid={testid}>
    {[["left-0 top-0", "border-l-4 border-t-4"], ["right-0 top-0", "border-r-4 border-t-4"], ["left-0 bottom-0", "border-l-4 border-b-4"], ["right-0 bottom-0", "border-r-4 border-b-4"]].map(([pos, b]) => (
      <span key={pos} className={`absolute ${pos} ${b} w-5 h-5`} style={{ borderColor: color }} />
    ))}
    {label && (
      <span className={`font-ps text-[13px] absolute -top-3 left-3 px-1.5 py-1 leading-none whitespace-nowrap ${labelBlink ? "blink" : ""}`} style={{ background: color, color: "#000" }}>
        {label}
      </span>
    )}
    {children}
  </div>
);

export const QuickTag = () => (
  <span className="self-start bg-[#00E436] text-black px-2.5 py-1 text-[22px] leading-none" data-testid="quick-play-tag">
    <span className="font-ps text-[13px]">QUICK PLAY</span> · based on job title only
  </span>
);

export const OneUpIcon = () => (
  <span className="relative shrink-0 w-12 h-12 flex items-center justify-center bg-black" data-testid="oneup-icon">
    <Heart size={34} />
    <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 font-ps text-[13px] leading-none text-[#00E436] bg-black px-1">1UP</span>
  </span>
);
