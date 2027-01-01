import { useEffect, useRef, useState } from "react";
import type { GameState } from "@/lib/server-game";
import { flightFrame } from "@/lib/flight-animation";

export function useFlightAnimation(round: GameState["round"]): number {
  const [frame, setFrame] = useState({ id: round.id, phase: round.phase, value: round.multiplier });
  const displayed = useRef(frame);
  const anchor = useRef({ from: round.multiplier, sample: round.multiplier, received: 0 });
  useEffect(() => {
    const previous = displayed.current;
    anchor.current = {
      from: previous.id === round.id && previous.phase === "FLYING" ? previous.value : round.multiplier,
      sample: round.multiplier,
      received: performance.now(),
    };
    if (previous.id !== round.id || round.phase !== "FLYING" || previous.phase !== "FLYING") {
      displayed.current = { id: round.id, phase: round.phase, value: round.multiplier };
      setFrame(displayed.current);
    }
  }, [round.id, round.phase, round.multiplier]);
  // Polls update the anchor instead of restarting the drawing loop.
  useEffect(() => {
    if (round.phase !== "FLYING") return;
    let request = 0;
    const draw = (now: number) => {
      const { from, sample, received } = anchor.current;
      const value = flightFrame(from, sample, now - received, displayed.current.value);
      displayed.current = { id: round.id, phase: round.phase, value };
      setFrame(displayed.current);
      request = requestAnimationFrame(draw);
    };
    request = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(request);
  }, [round.id, round.phase]);
  return frame.id === round.id && frame.phase === round.phase && round.phase === "FLYING" ? frame.value : round.multiplier;
}
