import { useState } from "react";
import type { GameAction, GameState } from "@/lib/server-game";
import { formatMoney } from "@/lib/format";

type BetRequest = Omit<GameAction, "betId">;
export function ServerBetPanel({ slot, state, disabled, onAction }: { slot: number; state: GameState; disabled: boolean; onAction: (action: BetRequest, betId?: string) => void }) {
  const [amount, setAmount] = useState("500");
  const [auto, setAuto] = useState("");
  const bet = state.bets.find((item) => item.round_id === state.round.id && item.slot === slot && item.status !== "cancelled");
  const label = bet?.status === "placed" ? state.round.phase === "COUNTDOWN" ? "Futa dau" : "CASH OUT" : "BET";
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (bet?.status === "placed") onAction({ action: state.round.phase === "COUNTDOWN" ? "cancel" : "cashout" }, bet.id);
    else onAction({ action: "bet", roundId: state.round.id, slot, amount: Number(amount), autoCashout: Number(auto) || 0 });
  };
  return <form aria-label={`Dau ${slot}`} onSubmit={submit} className="panel p-4">
    <div className="mb-3 flex justify-between text-xs text-muted-foreground"><span>Dau {slot}</span><span>Auto cashout ya server</span></div>
    <div className="grid grid-cols-2 gap-3">
      <div className="space-y-2">
        <label htmlFor={`stake-${slot}`} className="text-xs">Kiasi (TZS)</label>
        <input id={`stake-${slot}`} type="number" min={500} max={1000000} step="0.01" required value={amount} disabled={disabled || Boolean(bet)} onChange={(event) => setAmount(event.target.value)} className="field field-focus" />
        <label htmlFor={`auto-${slot}`} className="block text-xs">Auto cashout (hiari)</label>
        <input id={`auto-${slot}`} type="number" min={1.1} max={19.99} step="0.01" value={auto} disabled={disabled || Boolean(bet)} onChange={(event) => setAuto(event.target.value)} placeholder="Mfano 2.00" className="field field-focus" />
      </div>
      <button disabled={disabled || Boolean(bet && bet.status !== "placed") || (Boolean(state.account) && state.round.phase !== "COUNTDOWN" && !bet) || (bet?.status === "placed" && state.round.phase === "CRASHED")} className={`rounded-2xl p-3 text-center font-extrabold disabled:opacity-40 ${bet?.status === "placed" ? "bg-primary text-white" : "bg-success text-success-foreground"}`}>
        {label}<span className="mt-2 block text-xs">{formatMoney(bet?.amount ?? Number(amount))}</span>
      </button>
    </div>
    {bet && <p role="status" className="mt-3 text-xs">{bet.status === "cashed_out" ? `Umeshinda ${formatMoney(bet.payout)} (${bet.cashout_multiplier}x)` : bet.status === "lost" ? "Dau limepotea." : "Dau limehifadhiwa kwenye database."}</p>}
  </form>;
}
