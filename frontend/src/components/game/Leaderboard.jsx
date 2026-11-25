import { ordinal, ROW_COLORS } from "../../lib/api";

const GRID = "grid grid-cols-[52px_52px_minmax(0,1fr)_72px] md:grid-cols-[64px_64px_minmax(0,1fr)_80px] gap-3";

export const ScoreTable = ({ rows, testid, showYouRow = false, highlightMe = true }) => (
  <div className="flex flex-col gap-1 text-[24px] md:text-[28px] leading-[1.1]" data-testid={testid}>
    <div className={`${GRID} text-[22px] text-[#C2C3C7]`}>
      <span>RANK</span><span>NAME</span><span>JOB</span><span className="text-right">DAYS</span>
    </div>
    {rows.map((r, i) => {
      const me = highlightMe && r.me;
      return (
        <div
          key={`${r.initials}-${i}`}
          data-testid={`${testid}-row-${i}`}
          className={`${GRID} px-1.5 -mx-1.5`}
          style={{ color: me ? "#000" : ROW_COLORS[i % ROW_COLORS.length], background: me ? "#FFEC27" : "transparent" }}
        >
          <span>{ordinal(r.rank ?? i)}</span>
          <span>{r.initials}</span>
          <span className="truncate">{r.job_title}</span>
          <span className="text-right">{r.days}</span>
        </div>
      );
    })}
    {showYouRow && (
      <div className={`${GRID}`} style={{ color: "#FFF1E8" }} data-testid={`${testid}-you-row`}>
        <span>...</span><span>YOU</span><span>???</span><span className="text-right">????</span>
      </div>
    )}
  </div>
);
