import { useEffect, useRef } from "react";
import { desk, mountDesk } from "../../lib/desk3d";
import { ScenePlayer } from "./ScenePlayer";

// Always-mounted 3D scene; script/tools/days/phase drive it, screens may also call `desk` directly.
export const DeskScene = ({ script, tools, days, phase, playKey = 0, onDone }) => {
  const ref = useRef(null);
  useEffect(() => mountDesk(ref.current), []);
  useEffect(() => { desk.setTools(tools || []); }, [tools]);
  useEffect(() => { desk.setDays(days); }, [days]);
  useEffect(() => { if (phase) desk.setMode(phase); }, [phase]);
  return (
    <>
      <div className="fixed inset-0 z-0" style={{ background: "#120C1E" }}>
        <canvas
          ref={ref}
          data-testid="desk-scene-canvas"
          aria-label="Low-poly scene: a video editor in a beanie and headphones at a cosy desk at dusk, talking to a small floating AI robot"
          className="w-full h-full block cursor-pointer"
        />
      </div>
      {script?.length > 0 && <ScenePlayer script={script} tools={tools || []} playKey={playKey} onDone={onDone} />}
    </>
  );
};
