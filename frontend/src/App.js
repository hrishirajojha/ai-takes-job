import { useCallback, useEffect, useRef, useState } from "react";
import { Toaster } from "./components/ui/sonner";
import TitleScreen from "./components/game/TitleScreen";
import InitialsScreen from "./components/game/InitialsScreen";
import ScanningScreen from "./components/game/ScanningScreen";
import RevealScreen, { buildScript, resultIntro, sceneTools } from "./components/game/RevealScreen";
import { dialogue } from "./lib/dialogue";
import ClockIn, { clockedIn } from "./components/game/ClockIn";
import { music } from "./lib/music";
import { unlockStore } from "./lib/sound";

const MUSIC_FOR = { title: "lofi", initials: "lofi", scanning: "scan", reveal: "reveal", powerups: "power" };
import { prepareVoices } from "./lib/voice";
import PowerUpsScreen from "./components/game/PowerUpsScreen";
import { NotResumeScreen, OverloadScreen } from "./components/game/MessageScreens";
import { TeamDialog } from "./components/game/TeamDialog";
import { DeskScene } from "./components/game/DeskScene";
import { analyze, getLeaderboard, getTeam, joinTeam } from "./lib/api";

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
  const [initials, setInitials] = useState("YOU");
  const [titleMode, setTitleMode] = useState("quick");
  const [scene, setScene] = useState({});
  const [clocked, setClocked] = useState(clockedIn);
  useEffect(() => { music.setMode(MUSIC_FOR[phase] || "calm"); }, [phase]);
  useEffect(() => unlockStore.subscribe(() => { if (unlockStore.get()) music.start(); }), []);

  const loadScores = useCallback(() => getLeaderboard().then(setScores).catch(() => {}), []);
  useEffect(() => {
    loadScores();
    const code = teamParam();
    if (code) getTeam(code).then(setTeam).catch(() => {});
  }, [loadScores]);
  useEffect(() => { window.scrollTo(0, 0); }, [phase]);

  const insert = (payload) => { setPending(payload); setTitleMode(payload.jobTitle ? "quick" : "full"); setPhase("initials"); };

  const start = async (ini) => {
    const payload = { ...pending, initials: ini };
    setInitials(ini);
    setResult(null);
    setErrMsg(null);
    setPhase("scanning");
    try {
      const r = await analyze({ ...payload, teamCode: team?.code });
      if (r.is_resume && r.team_code) setTeam(await getTeam(r.team_code));
      setResult(r);
      setScene({ tools: sceneTools(r), days: r.days });
      prepareVoices(buildScript(r));
      if (r.days) dialogue.prepare(resultIntro(r));
    } catch (e) {
      const d = e.response?.data?.detail;
      setErrMsg(typeof d === "string" && d.length < 60 ? d : "The AI is in a meeting. Try again.");
      setPhase("error");
    }
  };

  const finishScan = useCallback(() => {
    const r = resultRef.current;
    if (r) setPhase(r.is_real_job === false ? "notjob" : !r.is_resume ? "notresume" : r.days < 30 ? "overload" : "reveal");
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
      {phase === "title" && clocked && <TitleScreen key={titleMode} scores={scores} team={team} onStart={insert} onOverload={overload} initialMode={titleMode} />}
      {phase === "initials" && <InitialsScreen initial={initials} onDone={start} onBack={() => setPhase("title")} />}
      {phase === "scanning" && <ScanningScreen ready={!!result} onFinish={finishScan} quick={!!pending?.jobTitle} />}
      {phase === "reveal" && result && <RevealScreen result={result} setScene={setScene} onContinue={() => setPhase("powerups")} onFullScan={fullScan} />}
      {phase === "powerups" && result && <PowerUpsScreen result={result} team={team} globalScores={scores} onTeam={() => setTeamOpen(true)} onRestart={restart} onFullScan={fullScan} />}
      {phase === "notresume" && <NotResumeScreen onRetry={restart} />}
      {phase === "notjob" && <NotResumeScreen notJob onRetry={restart} />}
      {phase === "error" && <NotResumeScreen message={errMsg} onRetry={restart} />}
      {phase === "overload" && <OverloadScreen onRetry={restart} />}
      <TeamDialog open={teamOpen} onOpenChange={setTeamOpen} team={team} onCreated={onTeamCreated} />
      <Toaster position="top-center" toastOptions={{ style: { fontFamily: "'Exo 2', system-ui, sans-serif", fontWeight: 800, fontSize: 15, background: "rgba(30,24,44,.92)", color: "#FFF4EA", border: "1px solid rgba(255,244,234,.2)", borderRadius: 18 } }} />
    </div>
  );
}
