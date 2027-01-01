// Visual extrapolation only; the server decides cashout and settlement.
export function flightFrame(from: number, sample: number, elapsedMs: number, previous: number): number {
  const elapsed = Math.max(0, elapsedMs);
  const target = sample * Math.exp(0.175 * elapsed / 1_000);
  const blend = Math.min(1, elapsed / 250);
  return Math.max(1, Math.min(20, Math.max(previous, from + (target - from) * blend)));
}
