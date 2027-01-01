import { Eye } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { GameState } from "@/lib/server-game";
import { PREDICTION_DURATION_MS, PREDICTION_FADE_MS } from "@/lib/prediction";

// Works like the reference game: a tap shows the multiplier, it fades and the button returns after 3.5s.
// The number is the one the server stored; nothing is generated in the browser.
export function PredictionButton({ prediction }: { prediction: GameState["prediction"] }) {
  const [shown, setShown] = useState<{ value: number | null } | null>(null);
  const [fading, setFading] = useState(false);
  const fadeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function clearTimers() {
    if (fadeTimer.current !== null) clearTimeout(fadeTimer.current);
    if (resetTimer.current !== null) clearTimeout(resetTimer.current);
  }
  useEffect(() => () => clearTimers(), []);
  function predict() {
    clearTimers();
    setFading(false);
    setShown({ value: prediction ? prediction.multiplier : null });
    fadeTimer.current = setTimeout(() => setFading(true), PREDICTION_DURATION_MS - PREDICTION_FADE_MS);
    resetTimer.current = setTimeout(() => {
      setShown(null);
      setFading(false);
    }, PREDICTION_DURATION_MS);
  }
  return (
    <button
      type="button"
      onClick={predict}
      aria-label={
        shown
          ? shown.value === null
            ? "Prediction haipatikani kutoka server"
            : `Predicted multiplier ${shown.value.toFixed(2)}x`
          : "PREDICTION"
      }
      className="flex min-h-[60px] cursor-pointer items-center justify-center gap-2 rounded-2xl border border-[#D8B4FE]/40 bg-linear-to-b from-[#A855F7] to-[#7E22CE] px-4 py-3 text-white shadow-[0_0_24px_rgba(168,85,247,0.32)] transition-all hover:from-[#B76EF9] hover:to-[#9333EA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fuchsia-300 active:scale-[0.98] sm:min-h-full sm:flex-col"
    >
      {shown ? (
        <span
          aria-live="polite"
          className={`text-2xl font-extrabold tracking-tight tabular-nums transition-opacity duration-300 sm:text-3xl ${fading ? "opacity-0" : "opacity-100"}`}
        >
          {shown.value === null ? "—" : `${shown.value.toFixed(2)}x`}
        </span>
      ) : (
        <>
          <Eye className="size-5 shrink-0" />
          <span className="whitespace-nowrap text-sm font-extrabold uppercase tracking-wider">PREDICTION</span>
        </>
      )}
    </button>
  );
}
