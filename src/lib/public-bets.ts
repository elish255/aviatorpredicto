import { z } from "zod";

export const publicBetsSchema = z.object({
  roundId: z.number(),
  bets: z.array(z.object({
    label: z.string(),
    amount: z.number(),
    status: z.enum(["placed", "cashed_out", "lost"]),
    payout: z.number(),
    multiplier: z.number().nullable(),
  })),
});
