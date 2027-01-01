import type { GameState } from "./server-game";
export const PREDICTION_DURATION_MS = 3500;
export const PREDICTION_FADE_MS = 450;
// Keep the fixed game's historical median; the client's sequence cannot predict server rounds.
export function historicalEstimate(history: GameState["history"]): number | null {
  const sorted = history
    .slice(0, 10)
    .map((round) => round.multiplier)
    .filter((value) => Number.isFinite(value) && value >= 1)
    .toSorted((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const upper = sorted[middle];
  if (upper === undefined) return null;
  const lower = sorted[middle - 1];
  return sorted.length % 2 || lower === undefined ? upper : (lower + upper) / 2;
}
export function predictionRound(round: GameState["round"]): number {
  return round.phase === "COUNTDOWN" ? round.id : round.id + 1;
}
