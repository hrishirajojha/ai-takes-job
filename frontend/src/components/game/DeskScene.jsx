import { useEffect, useRef } from "react";
import { mountDesk } from "../../lib/desk3d";

export const DeskScene = () => {
  const ref = useRef(null);
  useEffect(() => mountDesk(ref.current), []);
  return (
    <div className="fixed inset-0 z-0" style={{ background: "linear-gradient(#2B1F5C, #6A3A8E 45%, #C25C8E 75%, #F29A6B)" }}>
      <canvas
        ref={ref}
        data-testid="desk-scene-canvas"
        aria-label="Low-poly scene: a worker at a desk at dusk talking to a small floating AI robot"
        className="w-full h-full block cursor-pointer"
      />
    </div>
  );
};
