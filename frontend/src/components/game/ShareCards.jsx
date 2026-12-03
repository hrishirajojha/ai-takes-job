import { forwardRef } from "react";
import { Compass, Heart } from "lucide-react";
import { EMERGENT_LOGO, ordinal, tc } from "../../lib/api";
import { UNEMP_LEVELS, isExplorer } from "../../lib/lines";
import { logoSrc, TokenCoin, TOOL_DISCLAIMER } from "./TokenCoin";

const F = { fontFamily: "'Russo One', system-ui, sans-serif", fontWeight: 400, letterSpacing: "0.03em", textTransform: "uppercase" };
const SKY = "linear-gradient(#2B1F5C, #6A3A8E 45%, #C25C8E 72%, #F29A6B)";
const bgOf = (still) => (still ? `url(${still}) center / cover no-repeat` : SKY);
const n = (v) => Number(v).toLocaleString("en-US");

const UnempBody = ({ level, tall }) => (
  <div style={{ flexGrow: 1, padding: "0 64px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: tall ? "center" : "flex-start", marginTop: -40, position: "relative", gap: tall ? 26 : 14, textAlign: "center" }}>
    <span style={{ ...F, fontSize: 64, lineHeight: 1.05, color: "#FFF4EA" }}>AI CAN'T TAKE MY JOB</span>
    <span style={{ ...F, fontWeight: 700, fontSize: 230, lineHeight: 0.9, color: "#FFB067" }}>∞</span>
    <span style={{ fontSize: 40, color: "#CFC3DD" }}>(I don't have one.)</span>
    <span style={{ ...F, fontSize: 36, color: "#7CE0B5", background: "rgba(124,224,181,.12)", padding: "12px 30px", borderRadius: 999 }}>Hireability: Lv {level} · {UNEMP_LEVELS[level - 1]}</span>
  </div>
);

export const PortraitCard = forwardRef(({ r, host, levelled, still, tall = false, hearts = 0, critter = null, level = 1 }, ref) => {
  const days = levelled ? levelled.to : r.days;
  const tools = r.tools || [];
  const un = !!r.unemployed;
  return (
    <div ref={ref} style={{ width: 1080, height: tall ? 1920 : 1350, background: "#120E1C", color: "#FFF4EA", fontFamily: "'Belgiano Fix', 'Belgiano Serif', Georgia, serif", fontWeight: 400, fontSynthesis: "none", lineHeight: 1.4, display: "flex", flexDirection: "column", position: "relative", overflow: "hidden" }}>
      <div style={{ height: tall ? 1080 : 720, position: "relative", background: bgOf(still) }}>
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(18,14,28,.6) 0%, rgba(18,14,28,0) 28%, rgba(18,14,28,0) 60%, #120E1C 100%)" }} />
        {isExplorer() && (
          <span data-testid="explorer-badge" style={{ ...F, position: "absolute", top: 190, left: 60, display: "flex", alignItems: "center", gap: 12, fontSize: 24, color: "#120E1C", background: "#7CE0B5", padding: "10px 22px 10px 14px", borderRadius: 999, boxShadow: "0 8px 24px rgba(0,0,0,.45)" }}>
            <Compass size={30} strokeWidth={2.6} /> Office Explorer
          </span>
        )}
        <div style={{ position: "absolute", top: 52, left: 60, right: 60, display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <span style={{ ...F, fontWeight: 400, fontSize: 52, lineHeight: 1.05 }}>Days Before AI<br /><span style={{ color: "#FFB067" }}>Takes Your Job</span></span>
          <span style={{ ...F, fontSize: 26, background: "rgba(30,24,44,.8)", padding: "12px 26px", borderRadius: 28, maxWidth: 460, display: "flex", flexDirection: "column", alignItems: "flex-end", textAlign: "right", lineHeight: 1.2 }}><span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 408 }}>{tc(r.job_title)}</span>{un ? null : <span style={{ color: "#FFB067", fontFamily: "'Belgiano Fix', 'Belgiano Serif', Georgia, serif", fontWeight: 400, letterSpacing: 0, textTransform: "none", fontVariantNumeric: "tabular-nums" }}>{n(days)} days</span>}</span>
        </div>
        {un ? null : tools.length ? (
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 60, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
            {critter ? <img src={critter} alt="" style={{ width: 230, height: 230, borderRadius: "50%", border: `6px solid ${tools[0].brand_colour || "#FFB067"}`, boxShadow: "0 12px 40px rgba(0,0,0,.55)", objectFit: "cover" }} /> : <TokenCoin tool={tools[0]} size={230} />}
            <div style={{ display: "flex", gap: 26 }}>
              {tools.slice(1).map((t) => (
                <div key={t.name} style={{ display: "flex", alignItems: "center", gap: 12, background: "rgba(30,24,44,.82)", borderRadius: 999, padding: "8px 22px 8px 8px", fontSize: 26 }}>
                  <TokenCoin tool={t} size={70} /> {t.name} · {n(t.days)} days
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div style={{ position: "absolute", left: "50%", bottom: 120, transform: "translateX(-50%)", background: "rgba(30,24,44,.82)", borderRadius: 26, padding: "18px 34px", textAlign: "center", maxWidth: 860 }}>
            <span style={{ ...F, display: "block", fontSize: 26, color: "#FFB067" }}>Defeated by</span>
            <span style={{ fontSize: 40, lineHeight: 1.15 }}>{r.replacement_name}</span>
          </div>
        )}
      </div>
      {un ? <UnempBody level={level} tall={tall} /> : <div style={{ flexGrow: 1, padding: "0 64px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: tall ? "center" : "flex-start", marginTop: -70, position: "relative", gap: tall ? 22 : 8, textAlign: "center" }}>
        <span style={{ ...F, fontSize: 38, color: "#FFB067", lineHeight: 1.15, textWrap: "balance" }}>{tools.length ? <>{tools[0].logo_url && <img src={logoSrc(tools[0])} alt="" crossOrigin="anonymous" style={{ height: 44, width: 44, objectFit: "contain", background: "#fff", borderRadius: 10, marginRight: 14, verticalAlign: -6, display: "inline-block" }} />}{`${tools[0].name} takes my job in ${n(days)}\u00A0days`}</> : `Game over, ${tc(r.job_title)}. Continue?`}</span>
        {levelled && <span style={{ fontSize: 30, color: "#7CE0B5" }}>Started at {n(levelled.from)} → levelled up to {n(levelled.to)} days</span>}
        <span style={{ ...F, fontWeight: 700, fontSize: days > 9999 ? 190 : 220, lineHeight: 1 }}>{n(days)}<span style={{ fontSize: 72, color: "#FFB067" }}> days</span></span>
        <div style={{ display: "flex", gap: 48, alignItems: "center", fontSize: 32, color: "#CFC3DD" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 12 }}>
            Power-ups
            {[0, 1, 2].map((i) => <Heart key={i} size={40} strokeWidth={2.4} color={i < hearts ? "#FF7FB0" : "#5A4E6E"} fill={i < hearts ? "#FF7FB0" : "none"} />)}
          </span>
          <span>Tasks lost <span style={{ color: "#FFB067" }}>{r.automation_score}%</span></span>
        </div>
        {tools.length > 0 && <span style={{ fontSize: 22, color: "#CFC3DD", fontWeight: 700 }}>{TOOL_DISCLAIMER}</span>}
      </div>}
      <div style={{ margin: tall ? "0 44px 120px" : "0 44px 44px", height: 170, borderRadius: 40, background: "#2A1F3D", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 48px" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <span style={{ ...F, fontSize: 40 }}>Can you last longer?</span>
          <span style={{ fontSize: 26, color: "#CFC3DD" }}>Free to play. Takes 30 seconds.</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 70, height: 70, borderRadius: "50%", background: "#FFB067", boxShadow: "inset 0 -8px 0 rgba(0,0,0,.18)" }} />
          <div style={{ width: 70, height: 70, borderRadius: "50%", background: "#FF7FB0", boxShadow: "inset 0 -8px 0 rgba(0,0,0,.18)" }} />
          <span style={{ background: "#fff", borderRadius: 10, padding: 7, display: "flex", marginLeft: 6 }}><img src={EMERGENT_LOGO} alt="Emergent" crossOrigin="anonymous" style={{ height: 44, width: "auto", display: "block" }} /></span>
          <span style={{ ...F, fontSize: 22, lineHeight: 1.2, color: "#CFC3DD" }}>Built on<br />Emergent</span>
        </div>
      </div>
    </div>
  );
});

const GRID = { display: "grid", gridTemplateColumns: "88px minmax(0,1fr) 130px", gap: 16, alignItems: "center" };

export const LinkCard = forwardRef(({ rows, host, title, still }, ref) => (
  <div ref={ref} style={{ width: 1200, height: 627, display: "grid", gridTemplateColumns: "520px minmax(0,1fr)", background: "#120E1C", color: "#FFF4EA", fontFamily: "'Belgiano Fix', 'Belgiano Serif', Georgia, serif", fontWeight: 400, fontSynthesis: "none", lineHeight: 1.4, overflow: "hidden" }}>
    <div style={{ position: "relative", background: bgOf(still), backgroundPosition: "center" }}>
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(18,14,28,.75) 0%, rgba(18,14,28,.1) 45%, rgba(18,14,28,.85) 100%)" }} />
      <div style={{ position: "absolute", inset: 0, padding: "44px 44px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
        <span style={{ ...F, fontSize: 28, lineHeight: 1.05 }}>Days Before AI<br /><span style={{ color: "#FFB067" }}>Takes Your Job</span></span>
        <div>
          <span style={{ ...F, fontWeight: 700, display: "block", fontSize: 54, lineHeight: 1.02 }}>Who in your team goes first?</span>
          <span style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 14, fontSize: 22, color: "#CFC3DD" }}><span style={{ background: "#fff", borderRadius: 8, padding: 5, display: "flex" }}><img src={EMERGENT_LOGO} alt="Emergent" crossOrigin="anonymous" style={{ height: 28, width: "auto", display: "block" }} /></span>Built on Emergent</span>
        </div>
      </div>
    </div>
    <div style={{ padding: "44px 48px", display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
        <span style={{ ...F, fontSize: 34 }}>Office hi-scores</span>
        <span style={{ fontSize: 20, color: "#CFC3DD" }}>{title}</span>
      </div>
      <div style={{ ...GRID, fontSize: 17, color: "#CFC3DD", padding: "0 14px" }}><span>Rank</span><span>Job</span><span style={{ textAlign: "right" }}>Days</span></div>
      {rows.map((r, i) => (
        <div key={i} style={{ ...GRID, fontSize: 28, padding: "8px 14px", borderRadius: 16, background: r.me ? "#FFB067" : i % 2 ? "transparent" : "rgba(255,244,234,.05)", color: r.me ? "#2A1608" : "#FFF4EA" }}>
          <span style={{ ...F, whiteSpace: "nowrap" }}>{ordinal(r.rank ?? i)}</span>
          <span style={{ overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>{tc(r.job_title)}{r.me ? " (you)" : ""}</span>
          <span style={{ ...F, textAlign: "right" }}>{n(r.days)}</span>
        </div>
      ))}
      <span style={{ marginTop: "auto", fontSize: 22, color: "#CFC3DD" }}>Tag the colleague you think goes first. <span style={{ color: "#7CE0B5" }}>Team mode unlocked.</span></span>
    </div>
  </div>
));
