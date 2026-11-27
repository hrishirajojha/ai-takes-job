import { BACKEND } from "../../lib/api";

const OCT = "polygon(29% 0, 71% 0, 100% 29%, 100% 71%, 71% 100%, 29% 100%, 0 71%, 0 29%)";
export const logoSrc = (t) => (t.logo_url ? `${BACKEND}${t.logo_url}` : "");

export const TokenCoin = ({ tool, size = 64, testid }) => {
  const src = logoSrc(tool);
  return (
    <span data-testid={testid} title={tool.name} style={{ width: size, height: size, clipPath: OCT, background: tool.brand_colour || "#6A3A8E", display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      {src ? (
        <span style={{ width: size * 0.8, height: size * 0.8, borderRadius: "50%", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <img src={src} alt={tool.name} crossOrigin="anonymous" style={{ width: "62%", height: "62%", objectFit: "contain" }} />
        </span>
      ) : (
        <span style={{ fontFamily: "'Robot World', 'Audiowide', system-ui, sans-serif", fontWeight: 400, letterSpacing: "0.06em", textTransform: "uppercase", color: "#fff", fontSize: Math.max(9, size / Math.max(4.4, tool.name.length * 0.82)), lineHeight: 1.02, textAlign: "center", padding: size * 0.1, wordBreak: "normal", overflowWrap: "normal", ...(size < 48 ? { fontSize: size * 0.5 } : {}) }}>{size < 48 ? tool.name[0] : tool.name}</span>
      )}
    </span>
  );
};

export const TOOL_DISCLAIMER = "For fun. Not affiliated with or endorsed by the tools shown.";
