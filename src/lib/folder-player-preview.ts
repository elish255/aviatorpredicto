import type { GameState } from "./server-game";

const letters = "abcdefghjkmnpqrstuvwxyz0123456789";
const colors = ["#E11D48", "#7C3AED", "#0284C7", "#059669", "#D97706", "#2563EB", "#DB2777", "#4F46E5", "#0D9488", "#CA8A04", "#9333EA", "#DC2626"];
function seededRandom(seed: number) {
  let value = seed >>> 0;
  return () => {
    value |= 0; value = value + 1831565813 | 0;
    let mixed = Math.imul(value ^ value >>> 15, 1 | value);
    mixed = mixed + Math.imul(mixed ^ mixed >>> 7, 61 | mixed) ^ mixed;
    return ((mixed ^ mixed >>> 14) >>> 0) / 4294967296;
  };
}

// Exact display generator eA from the supplied ZIP. Never a real player count or wallet input.
export function folderPlayerPreview(round: GameState["round"], crashPoint: number) {
  const id = Math.max(1, round.id);
  const random = seededRandom(id * 2654435761 ^ 1367130551);
  const totalBetCount = 920 + Math.floor(random() * 1050);
  const rows = Array.from({ length: 26 }, (_, index) => {
    const first = letters[Math.floor(random() * letters.length)] ?? "a";
    const last = letters[Math.floor(random() * letters.length)] ?? "a";
    const color = colors[Math.floor(random() * colors.length)] ?? "#E11D48";
    const band = random();
    const stake = band < .08 ? 52000 + random() * 34000 : band < .28 ? 15000 + random() * 34000 : band < .62 ? 3000 + random() * 11500 : 500 + random() * 2450;
    const cents = Math.floor(random() * 99) / 100;
    const amount = Math.round((Math.floor(stake) + cents) * 100) / 100;
    const tier = random();
    const target = Math.round((tier < .22 ? 1.07 + random() * .42 : tier < .56 ? 1.49 + random() * 1.65 : tier < .8 ? 3.15 + random() * 4.8 : 8 + random() * 14) * 100) / 100;
    const won = round.phase !== "COUNTDOWN" && target < crashPoint && (round.phase === "CRASHED" || target <= round.multiplier);
    const status = won ? "cashed_out" : round.phase === "CRASHED" ? "lost" : "placed";
    return { id: `sample_${id}_${index}`, label: `${first}***${last}`, initials: `${first}${last}`.toUpperCase(), color, amount, multiplier: won ? target : null, payout: won ? Math.round(amount * target * 100) / 100 : 0, status, source: "Demo" };
  }).toSorted((a, b) => b.amount - a.amount);
  return { totalBetCount, rows };
}
