import { useEffect, useRef, useState } from "react";
import type { GameState } from "@/lib/server-game";

// Cosmetic position only. Never pass this value to payouts, bets or money labels.
const MAX_VISUAL_LEAD_MS = 1500;
const CORRECTION_MS = 250;
export function useFlightAnimation(round: GameState["round"], interpolate = true): number {
  const [frame, setFrame] = useState({ id: round.id, phase: round.phase, value: round.multiplier });
  const displayed = useRef({ id: round.id, phase: round.phase, value: round.multiplier });
  useEffect(() => {
    if (!interpolate || round.phase !== "FLYING") {
      displayed.current = { id: round.id, phase: round.phase, value: round.multiplier };
      setFrame(displayed.current);
      return;
    }
    const previous = displayed.current;
    const from = previous.id === round.id && previous.phase === "FLYING" ? previous.value : round.multiplier;
    const received = performance.now();
    let request = 0;
    let stopped = false;
    const draw = (now: number) => {
      if (stopped) return;
      const elapsed = Math.min(MAX_VISUAL_LEAD_MS, Math.max(0, now - received));
      // This is only an estimated drawing coordinate, not an outcome prediction.
      // Keep the current flight velocity across snapshots. A delayed snapshot
      // must not pull the plane backwards or pause it while it catches up.
      const difference = round.multiplier - from;
      const correctionRate = difference < 0
        ? Math.min(1000 / CORRECTION_MS, 0.175 * from * 0.8 / -difference)
        : 1000 / CORRECTION_MS;
      const seconds = elapsed / 1000;
      const position = from * Math.exp(0.175 * seconds)
        + difference * (1 - Math.exp(-correctionRate * seconds));
      const value = Math.max(1, Math.min(20, position));
      displayed.current = { id: round.id, phase: round.phase, value };
      setFrame(displayed.current);
      if (elapsed < MAX_VISUAL_LEAD_MS) request = requestAnimationFrame(draw);
    };
    request = requestAnimationFrame(draw);
    return () => { stopped = true; cancelAnimationFrame(request); };
  }, [round.id, round.phase, round.multiplier, interpolate]);
  if (!interpolate) return round.multiplier;
  return frame.id === round.id && frame.phase === round.phase && round.phase === "FLYING"
    ? frame.value : round.multiplier;
}
