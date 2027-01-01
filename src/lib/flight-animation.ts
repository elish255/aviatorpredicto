// Visual clock only; the server decides cashout and settlement.
// Same growth curve as the reference game: multiplier = e^(0.175 × seconds).
export const FLIGHT_RATE = 0.175;
export const FLIGHT_MAX = 20;

/** Estimates when the flight started, from one server sample and the time it arrived. */
export function flightStart(sample: number, receivedMs: number): number {
  return receivedMs - (Math.log(Math.max(1, sample)) / FLIGHT_RATE) * 1_000;
}

/** Multiplier shown at `nowMs` for a flight that started at `startMs`. */
export function flightValue(startMs: number, nowMs: number): number {
  const seconds = Math.max(0, nowMs - startMs) / 1_000;
  const value = Math.round(Math.exp(FLIGHT_RATE * seconds) * 100) / 100;
  return Math.max(1, Math.min(FLIGHT_MAX, value));
}
