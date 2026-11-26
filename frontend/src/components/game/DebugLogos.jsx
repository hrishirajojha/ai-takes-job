import { useEffect, useRef, useState } from "react";
import { drawBadge, loadLogo } from "../../lib/desk3d";
import { BACKEND } from "../../lib/api";

const Row = ({ t }) => {
  const ref = useRef(null);
  const [state, setState] = useState(t.logo_url ? "loading" : "no file");
  useEffect(() => {
    const c = ref.current;
    drawBadge(c, t.name, t.brand_colour, null);
    loadLogo(t.logo_url && `${BACKEND}${t.logo_url}`, t.name).then((img) => {
      if (img) { drawBadge(c, t.name, t.brand_colour, img); setState("ok"); } else if (t.logo_url) setState("failed");
    });
  }, [t]);
  return (
    <tr data-testid={`debug-logo-row-${t.logo_file}`} className="border-b border-white/10">
      <td className="py-2 pr-4 font-semibold">{t.name}</td>
      <td className="pr-4">{t.logo_url ? <img src={`${BACKEND}${t.logo_url}`} alt={t.name} className="h-12 w-12 object-contain bg-white rounded" /> : "—"}</td>
      <td className="pr-4"><canvas ref={ref} width={200} height={80} className="h-10 w-[100px] rounded" /></td>
      <td data-testid={`debug-logo-state-${t.logo_file}`} className={state === "ok" ? "text-[var(--mint)]" : "text-[#FF7F7F]"}>{state}</td>
    </tr>
  );
};

export default function DebugLogos() {
  const [tools, setTools] = useState([]);
  useEffect(() => { fetch(`${BACKEND}/api/debug/logos`).then((r) => r.json()).then(setTools); }, []);
  return (
    <main data-testid="debug-logos-page" className="h-[100dvh] overflow-auto p-6 text-[var(--fg)] bg-[var(--page)]">
      <h1 className="font-fred text-2xl mb-1">Logo check</h1>
      <p className="text-sm text-[var(--muted)] mb-4" data-testid="debug-logos-summary">{tools.length} tools · {tools.filter((t) => !t.logo_url).length} without a logo file. Temporary page, remove before launch.</p>
      <table className="text-sm"><tbody>{tools.map((t) => <Row key={t.name} t={t} />)}</tbody></table>
    </main>
  );
}
