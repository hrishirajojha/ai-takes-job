import { useEffect, useState } from "react";

export const useReducedMotion = () => {
  const q = "(prefers-reduced-motion: reduce)";
  const [r, setR] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const h = () => setR(m.matches);
    m.addEventListener("change", h);
    return () => m.removeEventListener("change", h);
  }, []);
  return r;
};

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
