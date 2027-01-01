import { Eye } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { GameState } from "@/lib/server-game";
import {
  historicalEstimate,
  predictionRound,
  PREDICTION_DURATION_MS,
  PREDICTION_FADE_MS,
} from "@/lib/prediction";

export function PredictionButton({
  round,
  history,
}: {
  round: GameState["round"];
  history: GameState["history"];
}) {
  const [snapshot, setSnapshot] = useState<{ value: number | null; target: number } | null>(null);
  const [fading, setFading] = useState(false);
  const fadeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function clearTimers() {
    if (fadeTimer.current !== null) clearTimeout(fadeTimer.current);
    if (resetTimer.current !== null) clearTimeout(resetTimer.current);
  }
  useEffect(() => () => clearTimers(), []);
  useEffect(() => {
    clearTimers();
    setSnapshot(null);
    setFading(false);
  }, [round.id, round.phase]);
  function predict() {
    clearTimers();
    setSnapshot({ value: historicalEstimate(history), target: predictionRound(round) });
    setFading(false);
    fadeTimer.current = setTimeout(
      () => setFading(true),
      PREDICTION_DURATION_MS - PREDICTION_FADE_MS,
    );
    resetTimer.current = setTimeout(() => {
      setSnapshot(null);
      setFading(false);
    }, PREDICTION_DURATION_MS);
  }
  return (
    <button
      type="button"
      onClick={predict}
      aria-label={
        snapshot
          ? snapshot.value === null
            ? "Prediction: hakuna historia ya kutosha"
            : `Historical estimate ${snapshot.value.toFixed(2)}x, round ${snapshot.target}`
          : "PREDICTION"
      }
      title="Makadirio ya historia tu; si matokeo halisi ya round ijayo."
      className="flex min-h-[60px] cursor-pointer items-center justify-center gap-2 rounded-2xl border border-[#D8B4FE]/40 bg-linear-to-b from-[#A855F7] to-[#7E22CE] px-4 py-3 text-white shadow-[0_0_24px_rgba(168,85,247,0.32)] transition-all hover:from-[#B76EF9] hover:to-[#9333EA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fuchsia-300 active:scale-[0.98] sm:min-h-full sm:flex-col"
    >
      <span
        aria-live="polite"
        className="flex flex-wrap items-center justify-center gap-2 sm:flex-col"
      >
        {snapshot ? (
          <span
            className={`text-center transition-opacity duration-300 ${fading ? "opacity-0" : "opacity-100"}`}
          >
            <span className="block text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl">
              {snapshot.value === null ? "—" : `${snapshot.value.toFixed(2)}x`}
            </span>
            <span className="block text-[10px] font-semibold">
              {snapshot.value === null ? "Hakuna historia" : `Makadirio · #${snapshot.target}`}
            </span>
          </span>
        ) : (
          <>
            <Eye className="size-5 shrink-0" />
            <span className="whitespace-nowrap text-sm font-extrabold uppercase tracking-wider">
              PREDICTION
            </span>
          </>
        )}
      </span>
      <span className="text-center text-[10px] leading-relaxed text-purple-100">
        Historia tu · Si uhakika
      </span>
    </button>
  );
}
