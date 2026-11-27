import { isMine, ordinal, tc } from "../../lib/api";

const GRID = "grid grid-cols-[44px_minmax(0,1fr)_64px] md:grid-cols-[52px_minmax(0,1fr)_72px] gap-2 items-center";

export const ScoreTable = ({ rows, testid, showYouRow = false, highlightMe = true }) => (
  <div className="flex flex-col gap-1 text-[16px] md:text-[17px]" data-testid={testid}>
    <div className={`${GRID} text-[13px] uppercase tracking-wide text-[var(--muted)] px-2`}>
      <span>Rank</span><span>Job</span><span className="text-right">Days</span>
    </div>
    {rows.map((r, i) => {
      const mine = r.me || isMine(r);
      const me = (highlightMe && r.me) || (!r.me && isMine(r));
      return (
        <div
          key={`${r.id || r.job_title}-${i}`}
          data-sep={r.sep || undefined}
          data-testid={`${testid}-row-${i}`}
          className={`${GRID} px-2 py-1.5 rounded-xl ${r.sep ? "mt-2" : ""}`}
          style={{ background: me ? "var(--accent)" : i % 2 ? "transparent" : "rgba(255,244,234,.05)", color: me ? "var(--ink)" : "var(--fg)" }}
        >
          <span className="font-fred" style={{ color: me ? "var(--ink)" : i === 0 ? "var(--accent)" : "var(--muted)" }}>{r.sep ? `#${r.rank + 1}` : ordinal(r.rank ?? i)}</span>
          <span className="truncate">{tc(r.job_title)}{mine && <span className="text-[12px] font-semibold opacity-80 ml-1" data-testid={`${testid}-you-tag-${i}`}>(you)</span>}</span>
          <span className="text-right font-fred font-semibold">{Number(r.days).toLocaleString("en-US")}</span>
        </div>
      );
    })}
    {showYouRow && (
      <div className={`${GRID} px-2 py-1.5 text-[var(--muted)]`} data-testid={`${testid}-you-row`}>
        <span>…</span><span>You (???)</span><span className="text-right">????</span>
      </div>
    )}
  </div>
);
