import { describe, expect, it } from "vitest";
import { demoBets } from "@/lib/demo-bets";

describe("Display-only Demo wagers", () => {
  it("always labels examples Demo without wallet or identity fields", () => {
    const round = Object.freeze({ id: 3, phase: "COUNTDOWN" as const, multiplier: 1, countdown: 4 });
    const rows = demoBets(round);
    expect(rows).toHaveLength(12);
    for (const row of rows) {
      expect(row.source).toBe("Demo"); expect(row.label).toMatch(/^[A-Za-z]+[0-9]{3}$/); expect(row.label).not.toContain("Demo");
      expect(row).not.toHaveProperty("userId"); expect(row).not.toHaveProperty("balance");
      expect(row.status).toBe("placed"); expect(row.payout).toBe(0);
    }
    expect(round.countdown).toBe(4);
  });
  it("keeps random-looking aliases stable in one round and varies them across rounds", () => {
    const round = { id: 3, phase: "COUNTDOWN" as const, multiplier: 1, countdown: 4 };
    const labels = demoBets(round).map((row) => row.label);
    expect(new Set(labels).size).toBe(12);
    expect(demoBets({ ...round, phase: "FLYING", multiplier: 2 }).map((row) => row.label)).toEqual(labels);
    expect(demoBets({ ...round, id: 4 }).map((row) => row.label)).not.toEqual(labels);
  });
  it("updates simulated rows from supplied round progress only and never invents a Live row", () => {
    const rows = demoBets({ id: 3, phase: "CRASHED", multiplier: 2, countdown: 0 });
    expect(rows.some((row) => row.status === "cashed_out")).toBe(true);
    expect(rows.some((row) => row.status === "lost")).toBe(true);
    expect(rows.every((row) => row.source === "Demo")).toBe(true);
    expect(rows.filter((row) => row.status === "cashed_out").every((row) => row.multiplier !== null && row.multiplier < 2)).toBe(true);
  });
});
