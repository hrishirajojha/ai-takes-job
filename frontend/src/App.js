import { useCallback, useEffect, useRef, useState } from "react";
import { Toaster } from "./components/ui/sonner";
import TitleScreen from "./components/game/TitleScreen";
import ScanningScreen from "./components/game/ScanningScreen";
import RevealScreen from "./components/game/RevealScreen";
import PowerUpsScreen from "./components/game/PowerUpsScreen";
import { NotResumeScreen, OverloadScreen } from "./components/game/MessageScreens";
import { TeamDialog } from "./components/game/TeamDialog";
import { SoundToggle } from "./components/game/Crt";
import { analyze, getLeaderboard, getTeam, joinTeam } from "./lib/api";
import { setSoundOn } from "./lib/sound";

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
  const [sound, setSound] = useState(false);

  const loadScores = useCallback(() => getLeaderboard().then(setScores).catch(() => {}), []);
  useEffect(() => {
    loadScores();
    const code = teamParam();
    if (code) getTeam(code).then(setTeam).catch(() => {});
  }, [loadScores]);
  useEffect(() => { window.scrollTo(0, 0); }, [phase]);

  const start = async (payload) => {
    setResult(null);
    setErrMsg(null);
    setPhase("scanning");
    try {
      const r = await analyze({ ...payload, teamCode: team?.code });
      if (r.is_resume && r.team_code) setTeam(await getTeam(r.team_code));
      setResult(r);
    } catch (e) {
      setErrMsg(e.response?.data?.detail || "THE BOSS IS IN A MEETING. TRY AGAIN.");
      setPhase("error");
    }
  };

  const finishScan = useCallback(() => {
    const r = resultRef.current;
    if (r) setPhase(!r.is_resume ? "notresume" : r.days < 30 ? "overload" : "reveal");
  }, []);

  const onTeamCreated = async (t) => {
    window.history.replaceState(null, "", `?team=${t.code}`);
    if (result?.score_id) await joinTeam(t.code, result.score_id);
    setTeam(await getTeam(t.code));
  };

  const restart = () => { setResult(null); setPhase("title"); loadScores(); };
  const toggleSound = () => { setSoundOn(!sound); setSound(!sound); };
  const overload = useCallback(() => setPhase("overload"), []);

  return (
    <div className="App">
      {phase === "title" && <TitleScreen scores={scores} team={team} onStart={start} onTeam={() => setTeamOpen(true)} onOverload={overload} />}
      {phase === "scanning" && <ScanningScreen ready={!!result} onFinish={finishScan} />}
      {phase === "reveal" && result && <RevealScreen result={result} onContinue={() => setPhase("powerups")} />}
      {phase === "powerups" && result && <PowerUpsScreen result={result} team={team} globalScores={scores} onTeam={() => setTeamOpen(true)} onRestart={restart} />}
      {phase === "notresume" && <NotResumeScreen onRetry={restart} />}
      {phase === "error" && <NotResumeScreen message={errMsg} onRetry={restart} />}
      {phase === "overload" && <OverloadScreen onRetry={restart} />}
      <TeamDialog open={teamOpen} onOpenChange={setTeamOpen} team={team} onCreated={onTeamCreated} />
      <SoundToggle on={sound} onToggle={toggleSound} />
      <Toaster position="top-center" toastOptions={{ style: { fontFamily: "'Press Start 2P', monospace", fontSize: 13, background: "#000", color: "#FFEC27", border: "4px solid #FFEC27", borderRadius: 0 } }} />
    </div>
  );
}
