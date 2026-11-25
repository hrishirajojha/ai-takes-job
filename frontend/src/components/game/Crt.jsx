export const Frame = ({ children, tint = "", testid, className = "" }) => (
  <div className="min-h-screen p-2.5 md:p-6" style={{ background: "#15151C" }}>
    <div className={`crt ${tint} ${className}`} data-testid={testid}>
      {children}
      <div className="vignette" />
      <div className="scan" />
    </div>
  </div>
);

export const Hud = ({ items, testid }) => (
  <div className="font-ps text-[13px] md:text-[15px] flex flex-wrap justify-between gap-x-6 gap-y-2" data-testid={testid}>
    {items.map(([k, v], i) => (
      <span key={i} data-testid={`${testid}-item-${i}`}>
        {k && <span className="text-[#FF004D]">{k}</span>} {v}
      </span>
    ))}
  </div>
);

export const SoundToggle = ({ on, onToggle }) => (
  <button
    data-testid="sound-toggle-button"
    onClick={onToggle}
    aria-pressed={on}
    className={`btn ${on ? "btn-g" : "btn-w"} fixed bottom-4 right-4 z-50`}
    style={{ minHeight: 44 }}
  >
    SOUND {on ? "ON" : "OFF"}
  </button>
);
