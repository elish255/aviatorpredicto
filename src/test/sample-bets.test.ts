import { describe, expect, it } from "vitest";
import { sampleBets } from "@/lib/sample-bets";

describe("Live preview bets", () => {
  it("lists the same 26 players for a round, largest stake first", () => {
    const first = sampleBets(12, 1, "COUNTDOWN");
    expect(first.rows).toHaveLength(26);
    expect(sampleBets(12, 1, "COUNTDOWN")).toEqual(first);
    expect(first.rows.map((row) => row.amount)).toEqual(first.rows.map((row) => row.amount).toSorted((a, b) => b - a));
    expect(first.rows.every((row) => row.status === "PLAYING" && row.payout === 0)).toBe(true);
    expect(first.totalBetCount).toBeGreaterThanOrEqual(920);
    expect(first.totalBetCount).toBeLessThan(1970);
  });
  it("cashes players out as the plane climbs and settles the rest at the crash", () => {
    const flying = sampleBets(12, 2, "FLYING");
    expect(flying.rows.every((row) => row.status !== "LOST")).toBe(true);
    for (const row of flying.rows.filter((item) => item.status === "CASHED_OUT")) {
      expect(row.multiplier).toBeLessThanOrEqual(2);
      expect(row.payout).toBeCloseTo(row.amount * row.multiplier, 2);
    }
    const crashed = sampleBets(12, 2, "CRASHED");
    expect(crashed.rows.every((row) => row.status !== "PLAYING")).toBe(true);
    expect(crashed.rows.filter((row) => row.status === "CASHED_OUT").every((row) => row.multiplier < 2)).toBe(true);
  });
});
