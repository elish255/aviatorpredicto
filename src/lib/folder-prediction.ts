// Ported from www.aviatorcash.site-2.zip (G3, z3, BT, Vs and lP).
// This sequence is independent of the current wallet game's server outcomes.
export const PREDICTION_DISPLAY_MS = 3500;
export const FOLDER_EPOCH_MS = 1760000000000;
const COUNTDOWN_MS = 5000;
const CRASHED_MS = 2800;
const GROWTH = 0.175;

function createSequence(): number[] {
  const values = [2, 1.2, 3.45, 1.55, 4.8, 1.12, 2.65, 7.2, 1.38, 2.15];
  let seed = 1096173889;
  while (values.length < 1000) {
    seed |= 0;
    seed = (seed + 1831565813) | 0;
    let mixed = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    const random = ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    const value = random < 0.06 ? 1.02 + random / 0.06 * 0.14
      : random < 0.52 ? 1.18 + (random - 0.06) / 0.46 * 0.92
      : random < 0.85 ? 2.1 + (random - 0.52) / 0.33 * 3.8
      : random < 0.96 ? 5.9 + (random - 0.85) / 0.11 * 5.6
      : 11.5 + (random - 0.96) / 0.04 * 8.5;
    values.push(Math.round(value * 100) / 100);
  }
  return values;
}

const sequence = createSequence();
const starts: number[] = [];
let cycleMs = 0;
for (const value of sequence) {
  starts.push(cycleMs);
  cycleMs += COUNTDOWN_MS + Math.max(250, Math.round(Math.log(Math.max(1.01, value)) / GROWTH * 1000)) + CRASHED_MS;
}

function locateRound(now: number) {
  const elapsed = now - FOLDER_EPOCH_MS;
  const cycle = Math.floor(elapsed / cycleMs);
  const position = ((elapsed % cycleMs) + cycleMs) % cycleMs;
  let low = 0;
  let high = sequence.length - 1;
  let index = 0;
  while (low <= high) {
    const middle = (low + high) >> 1;
    if ((starts[middle] ?? 0) <= position) { index = middle; low = middle + 1; }
    else high = middle - 1;
  }
  const offset = position - (starts[index] ?? 0);
  return { cycle, index, offset };
}

export function folderRound(now: number) {
  const { cycle, index, offset } = locateRound(now);
  const crashPoint = sequence[index] ?? 1;
  const duration = Math.max(250, Math.round(Math.log(Math.max(1.01, crashPoint)) / GROWTH * 1000));
  const phase: "COUNTDOWN" | "FLYING" | "CRASHED" = offset < COUNTDOWN_MS ? "COUNTDOWN" : offset < COUNTDOWN_MS + duration ? "FLYING" : "CRASHED";
  return {
    id: Math.max(1, cycle * sequence.length + index + 1),
    phase,
    countdown: phase === "COUNTDOWN" ? Math.max(1, Math.ceil((COUNTDOWN_MS - offset) / 1000)) : 0,
    multiplier: phase === "COUNTDOWN" ? 1 : phase === "CRASHED" ? crashPoint : Math.min(crashPoint, Math.max(1, Math.exp(GROWTH * (offset - COUNTDOWN_MS) / 1000))),
  };
}

export function folderPrediction(now: number): { roundNumber: number; crashPoint: number } {
  const { cycle, index, offset } = locateRound(now);
  const inCountdown = offset < COUNTDOWN_MS;
  const roundNumber = Math.max(1, cycle * sequence.length + index + 1);
  return {
    roundNumber: inCountdown ? roundNumber : roundNumber + 1,
    crashPoint: sequence[inCountdown ? index : (index + 1) % sequence.length] ?? 1,
  };
}
// Display-only previous hand for the supplied folder sequence.
export function folderCrashPoint(roundId: number): number {
  return sequence[((Math.max(1, roundId) - 1) % sequence.length)] ?? 1;
}
