import { useEffect, useRef, useState } from "react";
import type { GameState } from "@/lib/server-game";

const MAX_VISUAL_LEAD_MS = 1_500;
const CORRECTION_MS = 250;

export function useFlightAnimation(round: GameState["round"]): number {
  const [frame, setFrame] = useState({ id: round.id, phase: round.phase, value: round.multiplier });
  const displayed = useRef({ id: round.id, phase: round.phase, value: round.multiplier });

  useEffect(() => {
    if (round.phase !== "FLYING") {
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
      const position = round.multiplier * Math.exp(0.175 * elapsed / 1_000);
      const blend = Math.min(1, elapsed / CORRECTION_MS);
      const value = Math.max(1, Math.min(20, from + (position - from) * blend));
      displayed.current = { id: round.id, phase: round.phase, value };
      setFrame(displayed.current);
      if (elapsed < MAX_VISUAL_LEAD_MS) request = requestAnimationFrame(draw);
    };
    request = requestAnimationFrame(draw);
    return () => { stopped = true; cancelAnimationFrame(request); };
  }, [round.id, round.phase, round.multiplier]);

  return frame.id === round.id && frame.phase === round.phase && round.phase === "FLYING" ? frame.value : round.multiplier;
}
