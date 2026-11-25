import { Frame, Hud } from "./Crt";
import { Boss, Coin } from "./Sprites";
import { sfx } from "../../lib/sound";

export const NotResumeScreen = ({ message, notJob, onRetry }) => (
  <Frame tint="crt-red" testid="not-resume-screen">
    <div className="relative z-10 px-4 py-5 md:px-12 md:py-8 flex flex-col items-center gap-8 text-center min-h-[80vh] justify-center">
      <Hud testid="error-hud" items={[["1UP", "000000"], [null, "TILT"], ["CREDIT", "00"]]} />
      <Coin size={72} className="bob" />
      <span className="font-ps text-[#FF004D] glow-r leading-snug" style={{ fontSize: "clamp(20px, 5vw, 40px)" }} data-testid="not-resume-title">
        {message ? "ERROR" : notJob ? "THAT'S NOT A JOB." : "THAT'S NOT A RESUME."}
      </span>
      <span className="font-ps text-[#FFEC27] text-[14px] md:text-[20px] leading-relaxed" data-testid="not-resume-subtitle">
        {message || "INSERT A REAL COIN."}
      </span>
      <button className="btn btn-y" onClick={() => { sfx.click(); onRetry(); }} data-testid="retry-button">RETRY</button>
    </div>
  </Frame>
);

export const OverloadScreen = ({ onRetry }) => (
  <Frame tint="crt-red" testid="overload-screen">
    <div className="relative z-10 px-4 py-5 md:px-12 md:py-8 flex flex-col items-center gap-7 text-center min-h-[80vh] justify-center">
      <span className="font-ps flash-red text-[#FF004D] px-3 py-2 leading-snug" style={{ fontSize: "clamp(22px, 6vw, 48px)" }} data-testid="overload-title">SYSTEM OVERLOAD</span>
      <Boss size={160} className="shake" />
      <span className="text-[28px] md:text-[34px] leading-tight max-w-[700px]">The boss ate every task so fast it crashed. Under 30 days. Even the AI needs a long weekend.</span>
      <span className="font-ps text-[13px] md:text-[16px] text-[#FFEC27] blink">ERR 0x30: TOO MANY STATUS UPDATES</span>
      <button className="btn btn-y" onClick={() => { sfx.click(); onRetry(); }} data-testid="overload-retry-button">REBOOT</button>
    </div>
  </Frame>
);
