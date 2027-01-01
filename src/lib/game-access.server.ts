import { getCallerClient, getCallerUser } from "./supabase.server";
import { MIN_DEPOSIT } from "./payment-rules";

export const GAME_COOKIE = "aviator_game_access";
export type GameAccess = "ready" | "deposit-required" | "suspended";

// Never trust the legacy browser wallet as evidence of identity or a deposit.
export async function checkGameAccess(accessToken: string): Promise<GameAccess> {
  const user = await getCallerUser(accessToken);
  const client = getCallerClient(accessToken);
  const { data: profile, error: profileError } = await client.from("profiles")
    .select("activation_status").eq("id", user.id).single();
  if (profileError || !profile) throw new Error("Profile yako haikupatikana. Jaribu kuingia tena.");
  if (profile.activation_status !== "active") return "suspended";
  const { data: deposits, error } = await client.from("payments").select("id")
    .eq("user_id", user.id).eq("kind", "deposit").eq("status", "success")
    .gte("amount", MIN_DEPOSIT).limit(1);
  if (error) throw new Error("Imeshindikana kuthibitisha deposit. Jaribu tena.");
  return deposits?.length ? "ready" : "deposit-required";
}
