import type { GameState } from "./server-game";

const aliases = ["SkyPilot", "RedWing", "Falcon", "JetStar", "CloudRider", "Eagle", "Captain", "Swift", "Hawk", "Comet", "Ace", "Orbit", "Nova", "Phoenix", "Thunder", "Breeze"];

// Seeded display variety: stable within a round, never used for game outcomes.
function displayAlias(roundId: number, index: number): string {
  const value = (Math.imul(roundId + 1, 1664525) + Math.imul(index + 1, 1013904223)) >>> 0;
  return `${aliases[value % aliases.length]}${String(100 + value % 900)}`;
}

// Clearly labeled visual examples only. No network, account IDs or wallet writes.
export function demoBets(round: GameState["round"]) {
  return Array.from({ length: 12 }, (_, index) => {
    const amount = [500, 1000, 2500, 5000, 10000, 15000][(index + round.id) % 6] ?? 500;
    const target = [1.2, 1.5, 2, 3, 5, 10][index % 6] ?? 2;
    const won = round.phase !== "COUNTDOWN" && round.multiplier > target;
    return {
      label: displayAlias(round.id, index),
      amount,
      status: won ? "cashed_out" : round.phase === "CRASHED" ? "lost" : "placed",
      payout: won ? Math.floor(amount * target * 100) / 100 : 0,
      multiplier: won ? target : null,
      source: "Live",
    };
  });
}
