import type { SupabaseClient } from "@supabase/supabase-js";

// Also settle when a player returns directly to Dashboard/Withdraw after closing
// the game. Missing setup must not block existing deposits before rollout.
export async function settleGameIfInstalled(client: SupabaseClient): Promise<void> {
  const { error } = await client.rpc("aviator_state");
  if (error && error.code !== "PGRST202" && error.code !== "42883") {
    throw new Error("Imeshindikana kusasisha dau za mchezo. Jaribu tena kabla ya withdrawal.");
  }
}
