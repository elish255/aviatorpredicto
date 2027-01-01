// A descriptive statistic only: no access to future round outcomes.
export function historyPrediction(history: readonly { multiplier: number }[]): number | null {
  const values = history.slice(0, 20).map((round) => round.multiplier).filter((value) => Number.isFinite(value) && value >= 1).toSorted((a, b) => a - b);
  if (values.length < 3) return null;
  const middle = Math.floor(values.length / 2);
  const upper = values[middle];
  const lower = values[middle - 1];
  if (upper === undefined) return null;
  return Math.round((values.length % 2 === 0 && lower !== undefined ? (lower + upper) / 2 : upper) * 100) / 100;
}