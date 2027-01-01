import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { formatMoney } from "@/lib/format";
import type { GameAction, GameState } from "@/lib/server-game";

type BetRequest = Omit<GameAction, "betId">;

export function ServerBetPanel({ slot, state, disabled, onAction }: { slot: number; state: GameState; disabled: boolean; onAction: (action: BetRequest, betId?: string) => void }) {
  const [amount, setAmount] = useState("500");
  const [auto, setAuto] = useState("");
  const [autoOpen, setAutoOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const bet = state.bets.find((item) => item.round_id === state.round.id && item.slot === slot && item.status !== "cancelled");
  const locked = disabled || Boolean(bet);
  const liveBet = bet?.status === "placed";
  const showCollapsed = collapsed && !liveBet;
  const label = liveBet ? state.round.phase === "COUNTDOWN" ? "Futa dau" : state.round.phase === "FLYING" ? "CASH OUT" : "ROUND CLOSED" : bet?.status === "cashed_out" ? "CASHED OUT" : bet?.status === "lost" ? "ROUND CLOSED" : "BET";
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (liveBet && state.round.phase === "CRASHED") return;
    if (bet?.status === "placed") onAction({ action: state.round.phase === "COUNTDOWN" ? "cancel" : "cashout" }, bet.id);
    else onAction({ action: "bet", roundId: state.round.id, slot, amount: Number(amount), autoCashout: Number(auto) || 0 });
  };

  return <form aria-label={`Dau ${slot}`} onSubmit={submit} className="relative rounded-2xl border border-border bg-[#1a1b20] p-3.5 sm:p-4">
    {slot === 2 && !liveBet && <button type="button" aria-label={collapsed ? "Expand second bet panel" : "Minimize second bet panel"} onClick={() => setCollapsed(!collapsed)} className="absolute right-3 top-3 flex size-6 items-center justify-center rounded-full bg-secondary text-muted-foreground">{collapsed ? <Plus className="size-3" /> : <Minus className="size-3" />}</button>}
    {showCollapsed ? <p className="text-xs text-muted-foreground">Bet Panel 2</p> : <>
      <div className="mb-3 flex justify-center"><div className="inline-flex rounded-full border border-border bg-background p-0.5"><button type="button" disabled={locked} onClick={() => { setAutoOpen(false); setAuto(""); }} className={`rounded-full px-6 py-1 text-xs font-semibold ${!autoOpen ? "bg-muted text-foreground" : "text-muted-foreground"}`}>Bet</button><button type="button" disabled={locked} onClick={() => setAutoOpen(true)} className={`rounded-full px-6 py-1 text-xs font-semibold ${autoOpen ? "bg-muted text-foreground" : "text-muted-foreground"}`}>Auto</button></div></div>
      <div className="grid grid-cols-[1fr_1.15fr] gap-3">
        <div className="flex flex-col gap-2">
          <div className="flex items-center rounded-full border border-border bg-background px-2 py-1"><button type="button" disabled={locked} aria-label={`Decrease bet ${slot}`} onClick={() => setAmount(String(Math.max(500, Number(amount) - 500)))} className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary"><Minus className="size-3" /></button><input aria-label={`Kiasi (TZS) ${slot}`} id={`stake-${slot}`} type="number" min={500} max={1_000_000} step="0.01" required value={amount} disabled={locked} onChange={(event) => setAmount(event.target.value)} className="w-full min-w-0 bg-transparent px-1 text-center text-sm font-bold outline-none" /><button type="button" disabled={locked} aria-label={`Increase bet ${slot}`} onClick={() => setAmount(String(Math.min(1_000_000, Number(amount) + 500)))} className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary"><Plus className="size-3" /></button></div>
          <div className="grid grid-cols-3 gap-1">{[5_000, 10_000, 20_000].map((value) => <button key={value} type="button" disabled={locked} onClick={() => setAmount(String(value))} className="rounded-full border border-border bg-background py-1 text-[10px] font-semibold text-muted-foreground">{value.toLocaleString("en-US")}</button>)}</div>
          <div className="grid grid-cols-2 gap-1">{[500, 1_000].map((value) => <button key={value} type="button" disabled={locked} onClick={() => setAmount(String(value))} className={`rounded-full border py-1 text-[11px] font-semibold ${Number(amount) === value ? "border-border bg-muted text-foreground" : "border-border bg-background text-muted-foreground"}`}>{value.toFixed(2)}</button>)}</div>
        </div>
        <button
          type="submit"
          aria-label={bet?.status === "placed" && state.round.phase === "FLYING" ? `Cash out bet ${slot}` : label}
          disabled={disabled || Boolean(bet && bet.status !== "placed") || (Boolean(state.account) && state.round.phase !== "COUNTDOWN" && !bet) || (bet?.status === "placed" && state.round.phase === "CRASHED")}
          className={`min-h-[6.25rem] rounded-2xl border px-3 py-3 text-center font-extrabold text-white shadow-inner disabled:opacity-40 ${bet?.status === "placed" ? "border-amber-400 bg-gradient-to-b from-amber-400 to-amber-600 text-black" : "border-green-500 bg-gradient-to-b from-lime-400 via-green-500 to-green-600"}`}
        >
          {label}
          <span className="mt-1 block text-xs font-bold">
            {formatMoney(bet?.status === "placed" && state.round.phase === "FLYING"
              ? bet.amount * state.round.multiplier
              : bet?.amount ?? Number(amount))}
          </span>
          {bet?.status === "placed" && state.round.phase === "FLYING" && (
            <span className="mt-0.5 block text-[10px] font-semibold">{state.round.multiplier.toFixed(2)}x · Thibitisha cashout</span>
          )}
        </button>
      </div>
      {autoOpen && <div className="mt-3 flex items-center justify-between border-t border-border pt-3"><label htmlFor={`auto-${slot}`} className="text-xs text-muted-foreground">Auto Cash Out</label><input id={`auto-${slot}`} type="number" min={1.1} max={19.99} step="0.01" value={auto} disabled={locked} onChange={(event) => setAuto(event.target.value)} placeholder="2.00" className="w-24 rounded-full border border-border bg-background px-3 py-1 text-center text-xs" /></div>}
      {bet && <p role="status" className="mt-3 text-xs text-muted-foreground">{bet.status === "cashed_out" ? `Umeshinda ${formatMoney(bet.payout)} (${bet.cashout_multiplier}x)` : bet.status === "lost" ? "Dau limepotea." : "Dau limehifadhiwa kwenye server."}</p>}
    </>}
  </form>;
}
