import { describe, expect, it } from "vitest";
import { historyPrediction } from "@/lib/history-prediction";

describe("History estimates, never future outcomes", () => {
  it("does not invent an estimate without three completed valid rounds", () => {
    expect(historyPrediction([])).toBeNull();
    expect(historyPrediction([{ multiplier: 1 }, { multiplier: 2 }, { multiplier: NaN }])).toBeNull();
  });
  it("uses the historical median rather than an extreme win", () => {
    expect(historyPrediction([1.2, 2, 100].map((multiplier) => ({ multiplier })))).toBe(2);
    expect(historyPrediction([1, 2, 3, 100].map((multiplier) => ({ multiplier })))).toBe(2.5);
  });
  it("uses only the most recent twenty rounds", () => {
    expect(historyPrediction([...Array.from({ length: 20 }, () => ({ multiplier: 1.5 })), { multiplier: 100 }])).toBe(1.5);
  });
});