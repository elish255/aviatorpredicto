// Illustrative "live preview" rows for the All Bets list, as in the reference game.
// They are display-only: no wallet, bet or payout record is created for them.
import type { GameState } from "./server-game";

export type SampleBet = {
  id: string;
  username: string;
  initials: string;
  color: string;
  amount: number;
  status: "PLAYING" | "CASHED_OUT" | "LOST";
  multiplier: number;
  payout: number;
};

const COLORS = ["#E11D48", "#7C3AED", "#0284C7", "#059669", "#D97706", "#2563EB", "#DB2777", "#4F46E5", "#0D9488", "#CA8A04", "#9333EA", "#DC2626"];
const LETTERS = "abcdefghjkmnpqrstuvwxyz0123456789";

function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state |= 0;
    state = (state + 1831565813) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** Same rows for the same round; their status follows the round's phase and multiplier. */
export function sampleBets(
  roundId: number,
  multiplier: number,
  phase: GameState["round"]["phase"],
  count = 26,
): { totalBetCount: number; rows: SampleBet[] } {
  const round = Math.max(1, roundId);
  const next = seeded((round * 2654435761) ^ 1367130551);
  const totalBetCount = 920 + Math.floor(next() * 1050);
  const rows: SampleBet[] = [];
  for (let index = 0; index < count; index++) {
    const first = LETTERS[Math.floor(next() * LETTERS.length)] ?? "a";
    const last = LETTERS[Math.floor(next() * LETTERS.length)] ?? "z";
    const color = COLORS[Math.floor(next() * COLORS.length)] ?? "#7C3AED";
    const size = next();
    const stake = size < 0.08 ? 52_000 + next() * 34_000 : size < 0.28 ? 15_000 + next() * 34_000 : size < 0.62 ? 3_000 + next() * 11_500 : 500 + next() * 2_450;
    const cents = Math.floor(next() * 99) / 100;
    const amount = Math.round((Math.floor(stake) + cents) * 100) / 100;
    const band = next();
    const rawTarget = band < 0.22 ? 1.07 + next() * 0.42 : band < 0.56 ? 1.49 + next() * 1.65 : band < 0.8 ? 3.15 + next() * 4.8 : 8 + next() * 14;
    const target = Math.round(rawTarget * 100) / 100;
    const cashed = phase === "FLYING" ? target <= multiplier : phase === "CRASHED" ? target < multiplier : false;
    rows.push({
      id: `sample_${round}_${index}`,
      username: `${first}***${last}`,
      initials: `${first}${last}`.toUpperCase(),
      color,
      amount,
      status: cashed ? "CASHED_OUT" : phase === "CRASHED" ? "LOST" : "PLAYING",
      multiplier: cashed ? target : 0,
      payout: cashed ? Math.round(amount * target * 100) / 100 : 0,
    });
  }
  return { totalBetCount, rows: rows.toSorted((a, b) => b.amount - a.amount) };
}
