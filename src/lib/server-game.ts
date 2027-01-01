import { z } from "zod";

export const gameStateSchema = z.object({
  enabled: z.boolean(),
  round: z.object({ id: z.number().int(), phase: z.enum(["COUNTDOWN", "FLYING", "CRASHED"]), multiplier: z.number(), countdown: z.number() }),
  prediction: z.object({ roundId: z.number().int().nullable(), multiplier: z.number().min(1).max(20), target: z.enum(["current", "next"]) }).nullable(),
  history: z.array(z.object({ id: z.number(), multiplier: z.number() })),
  account: z.object({ id: z.string(), fullName: z.string(), balance: z.number(), active: z.boolean(), canBet: z.boolean() }).nullable(),
  bets: z.array(z.object({ id: z.string(), round_id: z.number(), slot: z.number(), amount: z.number(), auto_cashout: z.number(), status: z.enum(["placed", "cashed_out", "lost", "cancelled"]), payout: z.number(), cashout_multiplier: z.number().nullable(), created_at: z.string() })),
});
export type GameState = z.infer<typeof gameStateSchema>;

export const gameActionSchema = z.object({
  action: z.enum(["bet", "cashout", "cancel"]),
  betId: z.string().uuid(),
  roundId: z.number().int().positive().optional(),
  slot: z.number().int().min(1).max(2).optional(),
  amount: z.number().min(500).max(1_000_000).multipleOf(0.01).optional(),
  autoCashout: z.number().min(0).max(19.99).multipleOf(0.01).optional(),
});
export type GameAction = z.infer<typeof gameActionSchema>;
