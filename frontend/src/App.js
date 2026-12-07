import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { Toaster } from "./components/ui/sonner";
import TitleScreen from "./components/game/TitleScreen";
import ScanningScreen from "./components/game/ScanningScreen";
import RevealScreen, { buildScript, resultIntro, sceneTools } from "./components/game/RevealScreen";
import { dialogue } from "./lib/dialogue";
import ClockIn, { clockedIn } from "./components/game/ClockIn";
import { music } from "./lib/music";
import { sfx, unlockStore } from "./lib/sound";
import { desk } from "./lib/desk3d";

const MUSIC_FOR = { title: "lofi", scanning: "scan", reveal: "reveal", powerups: "power" };
import { clipsReady, prepareVoices } from "./lib/voice";
import { EXPLORER_LINE, FIXED_LINES, PROP_COUNT_LINE, PROP_JOKES, isExplorer } from "./lib/lines";

// Intro voices are requested before the 3D scene starts loading.
prepareVoices(FIXED_LINES.slice(0, 1));
prepareVoices(FIXED_LINES.slice(1));
// Loaded on demand (share-card renderer is heavy); prefetched once the page is idle.
const loadPowerUps = () => import("./components/game/PowerUpsScreen");
// Wake the backend and warm the share-card logo while the lamp intro is showing.
fetch(`${process.env.REACT_APP_BACKEND_URL}/api/warmup`).catch(() => null);
new Image().src = EMERGENT_LOGO;
const PowerUpsScreen = lazy(loadPowerUps);
import { NotResumeScreen, OverloadScreen } from "./components/game/MessageScreens";
import { TeamDialog } from "./components/game/TeamDialog";
import { DeskScene } from "./components/game/DeskScene";
import { EMERGENT_LOGO, analyze, errorCode, getLeaderboard, getTeam, joinTeam, rememberScore } from "./lib/api";

const teamParam = () => new URLSearchParams(window.location.search).get("team");

export default function App() {
  const [phase, setPhase] = useState("title");
  const [result, setResult] = useState(null);
  const resultRef = useRef(null);
  resultRef.current = result;
  const [errMsg, setErrMsg] = useState(null);
  const [scores, setScores] = useState([]);
  const [team, setTeam] = useState(null);
  const [teamOpen, setTeamOpen] = useState(false);
  const [pending, setPending] = useState(null);
  const [titleMode, setTitleMode] = useState("quick");
  const [scene, setScene] = useState({});
  const [clocked, setClocked] = useState(clockedIn);
  useEffect(() => { music.setMode(MUSIC_FOR[phase] || "calm"); }, [phase]);
  const [shareFirst, setShareFirst] = useState(false);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  useEffect(() => { const t = setTimeout(() => { loadPowerUps().catch(() => null); }, 6000); return () => clearTimeout(t); }, []);
  // Prop jokes load on first tap (saves mobile data on page load).
  const propsPrepared = useRef(false);
  const propSeen = useRef({});
  const propTaps = useRef(0);
  const onProp = useCallback((k) => {
    if (!["title", "powerups"].includes(phaseRef.current)) return false;
    if (!propsPrepared.current) { propsPrepared.current = true; prepareVoices([...Object.values(PROP_JOKES).flat(), PROP_COUNT_LINE[1], EXPLORER_LINE[1]].map((text) => ({ who: "bot", text }))); }
    if (dialogue.busy()) return true;
    const list = PROP_JOKES[k]; const i = (propSeen.current[k] = ((propSeen.current[k] ?? -1) + 1) % list.length);
    propTaps.current += 1;
    let seen = [];
    try { seen = JSON.parse(localStorage.getItem("dbai_props_seen") || "[]"); } catch { seen = []; }
    if (!seen.includes(k)) { seen.push(k); localStorage.setItem("dbai_props_seen", JSON.stringify(seen)); }
    const unlock = !isExplorer() && Object.keys(PROP_JOKES).every((p) => seen.includes(p));
    const lines = [propTaps.current === 10 ? PROP_COUNT_LINE : ["bot", list[i], { gag: "happy" }]];
    if (unlock) { localStorage.setItem("dbai_explorer", "1"); lines.push(EXPLORER_LINE); sfx.levelup(); } else sfx.click();
    dialogue.say(lines);
    return true;
  }, []);
  // Re-applied per screen so it survives the 3D scene mounting late.
  useEffect(() => { desk.setHandlers({ onProp }); desk.setPropsActive(clocked && ["title", "powerups"].includes(phase)); }, [phase, clocked, onProp]);
  useEffect(() => unlockStore.subscribe(() => { if (unlockStore.get()) music.start(); }), []);

  const loadScores = useCallback(() => getLeaderboard().then(setScores).catch(() => {}), []);
  useEffect(() => {
    loadScores();
    const code = teamParam();
    if (code) getTeam(code).then(setTeam).catch(() => {});
  }, [loadScores]);
  useEffect(() => { window.scrollTo(0, 0); }, [phase]);


  const soft = (code, fn) => { try { const p = fn(); if (p?.catch) p.catch((e) => console.warn(`[dbai] ${code}`, e)); } catch (e) { console.warn(`[dbai] ${code}`, e); } };
  const [isRetry, setIsRetry] = useState(false);
  const start = async (payload, retry = false) => {
    setIsRetry(retry);
    setPending(payload);
    setTitleMode(payload.jobTitle ? "quick" : "full");
    setResult(null);
    setErrMsg(null);
    setPhase("scanning");
    let r;
    const t0 = performance.now();
    try {
      r = await analyze({ ...payload, teamCode: team?.code });
    } catch (e) {
      const code = errorCode(e);
      console.error(`[dbai] analyze failed: ${code}`);
      setErrMsg(code);
      setPhase("error");
      return;
    }
    const tAi = performance.now();
    if (r.score_id) soft("SCORE_REMEMBER", () => rememberScore(r.score_id));
    soft("SCENE", () => setScene({ tools: sceneTools(r), days: r.unemployed ? "∞" : r.days }));
    sceneTools(r).forEach((x) => { if (x.logoUrl) new Image().src = x.logoUrl; });
    if (r.days || r.unemployed) {
      // The reveal starts once the first 2 lines' audio is ready; the rest generate while it plays.
      const script = buildScript(r);
      soft("VOICE", () => { prepareVoices(script.slice(0, 2)); prepareVoices(script.slice(2)); });
      await clipsReady(script.slice(0, 2), 3000);
    }
    const t = { ...(r.timing || {}), request: Math.round(tAi - t0), voice: Math.round(performance.now() - tAi), total: Math.round(performance.now() - t0), mode: r.mode };
    (window.__dbaiScanTimings = window.__dbaiScanTimings || []).push(t);
    console.info("[dbai] SCAN_TIMING", JSON.stringify(t));
    setResult(r);
    if (r.days || r.unemployed) soft("DIALOGUE", () => dialogue.prepare(resultIntro(r)));
    if (r.is_resume && r.team_code) soft("TEAM", () => getTeam(r.team_code).then(setTeam));
  };

  const finishScan = useCallback(() => {
    const r = resultRef.current;
    if (r) setPhase(r.is_real_job === false ? "notjob" : !r.is_resume ? "notresume" : r.unemployed ? "reveal" : r.days < 30 ? "overload" : "reveal");
  }, []);

  const onTeamCreated = async (t) => {
    window.history.replaceState(null, "", `?team=${t.code}`);
    if (result?.score_id) await joinTeam(t.code, result.score_id);
    setTeam(await getTeam(t.code));
  };

  const restart = () => { setScene({}); setResult(null); setTitleMode("quick"); setPhase("title"); loadScores(); };
  const fullScan = () => { setTitleMode("full"); restart(); };
  const overload = useCallback(() => setPhase("overload"), []);

  return (
    <div className="App">
      <DeskScene {...scene} />
      {!clocked && <ClockIn onDone={() => setClocked(true)} />}
      {phase === "title" && clocked && <TitleScreen key={titleMode} scores={scores} team={team} onStart={(p) => start(p)} onOverload={overload} initialMode={titleMode} />}
      {phase === "scanning" && <ScanningScreen ready={!!result} onFinish={finishScan} quick={!!pending?.jobTitle} say={pending?.say} retry={isRetry} />}
      {phase === "reveal" && result && <RevealScreen result={result} setScene={setScene} onContinue={() => { setShareFirst(false); setPhase("powerups"); }} onShare={() => { setShareFirst(true); setPhase("powerups"); }} onFullScan={fullScan} />}
      {phase === "powerups" && result && <Suspense fallback={null}><PowerUpsScreen initialStep={shareFirst ? "B" : "A"} result={result} team={team} globalScores={scores} onTeam={() => setTeamOpen(true)} onRestart={restart} onFullScan={fullScan} /></Suspense>}
      {phase === "notresume" && <NotResumeScreen reason={result?.reason} onRetry={restart} />}
      {phase === "notjob" && <NotResumeScreen notJob onRetry={restart} />}
      {phase === "error" && <NotResumeScreen message={errMsg} onRetry={() => start(pending, true)} onBack={restart} />}
      {phase === "overload" && <OverloadScreen onRetry={restart} />}
      <TeamDialog open={teamOpen} onOpenChange={setTeamOpen} team={team} onCreated={onTeamCreated} />
      <Toaster position="top-center" toastOptions={{ style: { fontFamily: "'Belgiano Fix', 'Belgiano Serif', Georgia, serif", fontWeight: 400, fontSize: 15, lineHeight: 1.4, background: "rgba(30,24,44,.92)", color: "#FFF4EA", border: "1px solid rgba(255,244,234,.2)", borderRadius: 18 } }} />
    </div>
  );
}
