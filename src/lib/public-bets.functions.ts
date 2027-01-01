import { createServerFn } from "@tanstack/react-start";
import { publicBetsSchema } from "./public-bets";

export const getPublicBets = createServerFn({ method: "GET" }).handler(async () => {
  const { getAdminClient } = await import("./supabase.server");
  const { data, error } = await getAdminClient().rpc("aviator_public_bets");
  if (error) throw new Error("Orodha ya wachezaji haipatikani kwa sasa.");
  return data ? publicBetsSchema.parse(data) : { roundId: 0, bets: [] };
});
