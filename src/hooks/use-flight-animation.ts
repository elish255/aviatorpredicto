import { useEffect, useRef, useState } from "react";
import type { GameState } from "@/lib/server-game";
import { flightStart, flightValue } from "@/lib/flight-animation";

// The plane follows one continuous clock per round, like the reference game,
// instead of stepping from one server sample to the next.
export function useFlightAnimation(round: GameState["round"]): number {
  const [frame, setFrame] = useState({ id: round.id, phase: round.phase, value: round.multiplier });
  const clock = useRef({ id: round.id, start: 0, target: 0, ready: false, shown: 1 });
  useEffect(() => {
    if (round.phase !== "FLYING") {
      clock.current.ready = false;
      return;
    }
    const estimate = flightStart(round.multiplier, performance.now());
    const current = clock.current;
    if (current.id !== round.id || !current.ready) {
      clock.current = { id: round.id, start: estimate, target: estimate, ready: true, shown: round.multiplier };
    } else {
      // A sample that arrived faster gives an earlier, more accurate start. Later ones never pull the plane back.
      current.target = Math.min(current.target, estimate);
    }
  }, [round.id, round.phase, round.multiplier]);
  // Server samples only correct the clock; they never restart the drawing loop.
  useEffect(() => {
    if (round.phase !== "FLYING") return;
    let request = 0;
    const draw = (now: number) => {
      const current = clock.current;
      if (current.ready && current.id === round.id) {
        current.start += (current.target - current.start) * 0.2;
        current.shown = Math.max(current.shown, flightValue(current.start, now));
        setFrame({ id: round.id, phase: round.phase, value: current.shown });
      }
      request = requestAnimationFrame(draw);
    };
    request = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(request);
  }, [round.id, round.phase]);
  return frame.id === round.id && frame.phase === round.phase && round.phase === "FLYING" ? frame.value : round.multiplier;
}
