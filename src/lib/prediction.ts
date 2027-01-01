import type { GameState } from "./server-game";
export const PREDICTION_DURATION_MS = 3500;
export const PREDICTION_FADE_MS = 450;
export function predictionLabel(prediction: NonNullable<GameState["prediction"]>): string {
  return prediction.target === "current" && prediction.roundId !== null ? `Round #${prediction.roundId}` : "Round ijayo";
}
