import { useEffect, useRef, useState } from "react";
import type { GameState } from "@/lib/server-game";

const TRANSITION_MS = 850;
// Visual interpolation only: never extrapolate beyond a confirmed multiplier.
export function useFlightAnimation(round: GameState["round"]): number {
  const [frame, setFrame] = useState({ id: round.id, phase: round.phase, value: round.multiplier });
  const displayed = useRef({ id: round.id, phase: round.phase, value: round.multiplier });
  useEffect(() => {
    const previous = displayed.current;
    const target = round.multiplier;
    if (round.phase !== "FLYING" || previous.id !== round.id || previous.phase !== "FLYING" || target <= previous.value) {
      displayed.current = { id: round.id, phase: round.phase, value: target };
      setFrame(displayed.current);
      return;
    }
    const from = previous.value;
    const started = performance.now();
    let request = 0;
    let stopped = false;
    const draw = (now: number) => {
      if (stopped) return;
      const fraction = Math.min(1, Math.max(0, (now - started) / TRANSITION_MS));
      const value = Math.min(target, from + (target - from) * fraction);
      displayed.current = { id: round.id, phase: round.phase, value };
      setFrame(displayed.current);
      if (fraction < 1) request = requestAnimationFrame(draw);
    };
    request = requestAnimationFrame(draw);
    return () => { stopped = true; cancelAnimationFrame(request); };
  }, [round.id, round.phase, round.multiplier]);
  // Crash/new-round renders are immediate; no stale in-flight frame survives.
  return frame.id === round.id && frame.phase === round.phase && round.phase === "FLYING"
    ? Math.min(round.multiplier, frame.value) : round.multiplier;
}
