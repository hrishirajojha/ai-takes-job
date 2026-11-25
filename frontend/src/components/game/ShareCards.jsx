import { forwardRef } from "react";
import { Boss, Heart } from "./Sprites";
import { ordinal, ROW_COLORS } from "../../lib/api";

const PS = { fontFamily: "'Press Start 2P', monospace" };
const LOGO = { ...PS, color: "#FFEC27", lineHeight: 1.25, textAlign: "center" };

export const PortraitCard = forwardRef(({ r, host, levelled }, ref) => (
  <div ref={ref} style={{ width: 1080, height: 1350, background: "#15151C", fontFamily: "'VT323', monospace", color: "#FFF1E8", display: "flex", flexDirection: "column" }}>
    <div style={{ height: 240, background: "#1D2B53", borderBottom: "10px solid #000", boxShadow: "inset 0 -8px 0 #29ADFF", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <span style={{ ...LOGO, fontSize: 50, textShadow: "5px 5px 0 #FF004D, 10px 10px 0 #7E2553" }}>DAYS BEFORE AI<br />TAKES YOUR JOB</span>
    </div>
    <div style={{ flexGrow: 1, padding: "40px 50px", display: "flex" }}>
      <div style={{ position: "relative", flexGrow: 1, borderRadius: 36, background: "#000", boxShadow: "inset 0 0 160px rgba(41,173,255,0.18), 0 0 0 10px #2A2A35", overflow: "hidden", padding: "44px 52px", display: "flex", flexDirection: "column", alignItems: "center", gap: 24 }}>
        <div style={{ alignSelf: "stretch", display: "flex", justifyContent: "space-between", ...PS, fontSize: 22 }}>
          <span><span style={{ color: "#FF004D" }}>1UP</span> {r.initials}</span>
          <span><span style={{ color: "#FF004D" }}>HI</span> 9999</span>
        </div>
        <span style={{ ...PS, fontSize: 76, color: "#FF004D", textShadow: "6px 6px 0 #7E2553", marginTop: 6 }}>GAME OVER</span>
        <span style={{ ...PS, fontSize: 26, color: "#29ADFF", textAlign: "center", lineHeight: 1.4 }}>{r.job_title}</span>
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <Boss size={176} />
          <div style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 520 }}>
            <span style={{ ...PS, fontSize: 16, color: "#C2C3C7" }}>DEFEATED BY</span>
            <span style={{ ...PS, fontSize: 28, lineHeight: 1.35 }}>{r.replacement_name}</span>
          </div>
        </div>
        <span style={{ ...PS, fontSize: 30, marginTop: 4 }}>CONTINUE?</span>
        {levelled && (
          <span style={{ ...PS, fontSize: 18, color: "#00E436", textAlign: "center", lineHeight: 1.5 }}>
            STARTED AT {levelled.from.toLocaleString("en-US")} → LEVELLED UP TO {levelled.to.toLocaleString("en-US")} DAYS
          </span>
        )}
        <div style={{ display: "flex", alignItems: "flex-end", gap: 22 }}>
          <span style={{ ...PS, fontSize: levelled && levelled.to > 999 ? 150 : 170, lineHeight: 1, color: "#FFEC27", textShadow: "8px 8px 0 #AB5236" }}>{(levelled ? levelled.to : r.days).toLocaleString("en-US")}</span>
          <span style={{ ...PS, fontSize: 34, paddingBottom: 14 }}>DAYS</span>
        </div>
        <div style={{ alignSelf: "stretch", display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "auto", ...PS, fontSize: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <span>SKILLS</span>
            {[0, 1, 2].map((i) => <Heart key={i} size={42} on={i < Math.min(3, r.human_skills.length)} />)}
          </div>
          <span>TASKS LOST <span style={{ color: "#FFEC27" }}>{r.automation_score}%</span></span>
        </div>
        <div className="scan" style={{ zIndex: 1 }} />
      </div>
    </div>
    <div style={{ height: 170, background: "#FF004D", borderTop: "10px solid #000", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 56px" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <span style={{ ...PS, fontSize: 22, color: "#000" }}>CAN YOU LAST LONGER?</span>
        <span style={{ ...PS, fontSize: 16, color: "#FFF1E8" }}>{host}</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
        <div style={{ width: 74, height: 74, borderRadius: "50%", background: "#FFEC27", boxShadow: "inset 0 -8px 0 #FFA300, 0 0 0 6px #000" }} />
        <div style={{ width: 74, height: 74, borderRadius: "50%", background: "#00E436", boxShadow: "inset 0 -8px 0 #008751, 0 0 0 6px #000" }} />
        <span style={{ ...PS, fontSize: 13, lineHeight: 1.6, color: "#000" }}>BUILT ON<br />EMERGENT</span>
      </div>
    </div>
  </div>
));

const GRID = { display: "grid", gridTemplateColumns: "70px 70px minmax(0,1fr) 90px", gap: 14 };

export const LinkCard = forwardRef(({ rows, host, title }, ref) => (
  <div ref={ref} style={{ width: 1200, height: 627, position: "relative", overflow: "hidden", boxSizing: "border-box", padding: "44px 52px", background: "#000", boxShadow: "inset 0 0 0 8px #1D2B53, inset 0 0 120px rgba(41,173,255,0.16)", fontFamily: "'VT323', monospace", color: "#FFF1E8", display: "grid", gridTemplateColumns: "500px minmax(0,1fr)", gap: 48 }}>
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <span style={{ ...PS, fontSize: 24, lineHeight: 1.35, color: "#FFEC27", textShadow: "3px 3px 0 #FF004D, 6px 6px 0 #7E2553" }}>DAYS BEFORE AI<br />TAKES YOUR JOB</span>
      <span style={{ ...PS, fontSize: 30, lineHeight: 1.4 }}>WHO IN YOUR<br />TEAM GOES<br />FIRST?</span>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 18, marginTop: "auto" }}>
        <Boss size={112} />
        <div style={{ display: "flex", flexDirection: "column", gap: 8, paddingBottom: 6 }}>
          <span style={{ fontSize: 28, lineHeight: 1, color: "#C2C3C7" }}>Insert your resume at</span>
          <span style={{ ...PS, fontSize: 14, color: "#00E436", wordBreak: "break-all" }}>{host}</span>
        </div>
      </div>
    </div>
    <div style={{ display: "flex", flexDirection: "column", gap: 10, border: "4px solid #FFF1E8", padding: "22px 26px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <span style={{ ...PS, fontSize: 16, color: "#29ADFF" }}>OFFICE HI-SCORES</span>
        <span style={{ fontSize: 22, color: "#C2C3C7" }}>{title}</span>
      </div>
      <div style={{ ...GRID, fontSize: 24, color: "#C2C3C7", marginTop: 4 }}><span>RANK</span><span>NAME</span><span>JOB</span><span style={{ textAlign: "right" }}>DAYS</span></div>
      {rows.map((r, i) => (
        <div key={i} style={{ ...GRID, fontSize: 34, lineHeight: 1.05, color: r.me ? "#000" : ROW_COLORS[i % 6], background: r.me ? "#FFEC27" : "transparent", padding: "2px 6px", margin: "0 -6px" }}>
          <span>{ordinal(r.rank ?? i)}</span><span>{r.initials}</span>
          <span style={{ overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>{r.job_title}</span>
          <span style={{ textAlign: "right" }}>{r.days}</span>
        </div>
      ))}
      <span style={{ marginTop: "auto", fontSize: 26, lineHeight: 1.1 }}>Tag the colleague you think goes first. <span style={{ color: "#FFEC27" }}>2P mode unlocked.</span></span>
    </div>
    <div className="scan" />
  </div>
));
