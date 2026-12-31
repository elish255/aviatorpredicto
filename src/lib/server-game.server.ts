import { getAdminClient, getCallerClient, getCallerUser } from "./supabase.server";
import { gameStateSchema, type GameAction, type GameState } from "./server-game";

export async function readGameState(accessToken?: string): Promise<GameState> {
  if (accessToken) await getCallerUser(accessToken);
  // Public state never accepts a viewer ID. auth.uid() belongs to the token only.
  const client = accessToken ? getCallerClient(accessToken) : getAdminClient();
  const { data, error } = await client.rpc("aviator_state");
  if (error) throw new Error("Mchezo haupatikani. Hakikisha game-wallet.sql imeendeshwa kisha jaribu tena.");
  return gameStateSchema.parse(data);
}
export async function runGameAction(accessToken: string, action: GameAction): Promise<GameState> {
  await getCallerUser(accessToken);
  const { data, error } = await getCallerClient(accessToken).rpc("aviator_action", {
    _action: action.action, _bet_id: action.betId, _round_id: action.roundId ?? null,
    _slot: action.slot ?? null, _amount: action.amount ?? null, _auto_cashout: action.autoCashout ?? 0,
  });
  if (error) {
    // Do not forward SQL/provider internals to the browser.
    const known = ["Dau zimesitishwa kwa sasa.", "Ingia kwenye akaunti kwanza.", "Dau hili si lako.", "Dau halikupatikana.", "Akaunti imesitishwa.", "Weka deposit ya angalau TZS 15,000 kwanza.", "Subiri round inayofuata.", "Salio halitoshi.", "Dau haliwezi kufutwa baada ya kupaa.", "Ndege bado haijapaa.", "Request ID imetumika kwa dau tofauti."];
    throw new Error(known.includes(error.message) ? error.message : "Action haijakamilika. Kagua salio na historia kabla ya kujaribu tena.");
  }
  return gameStateSchema.parse(data);
}
