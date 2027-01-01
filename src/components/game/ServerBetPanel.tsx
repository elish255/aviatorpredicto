import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import type { GameAction, GameState } from "@/lib/server-game";
import { formatMoney } from "@/lib/format";

type BetRequest = Omit<GameAction, "betId">;
export function ServerBetPanel({ slot, state, disabled, onAction }: { slot: number; state?: GameState; disabled: boolean; onAction: (action: BetRequest, betId?: string) => void }) {
  const [amount, setAmount] = useState("500");
  const [auto, setAuto] = useState("2");
  const [autoOpen, setAutoOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const game = state ?? { enabled: false, account: null, round: { id: 0, phase: "COUNTDOWN", multiplier: 1, countdown: 0 }, history: [], bets: [] };
  const unavailable = disabled || !state;
  const bet = game.bets.find((item) => item.round_id === game.round.id && item.slot === slot && item.status !== "cancelled");
  const locked = unavailable || Boolean(bet);
  const label = bet?.status === "placed" ? game.round.phase === "COUNTDOWN" ? "CANCEL" : "CASH OUT" : bet?.status === "cashed_out" ? "CASHED OUT" : "BET";
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (unavailable) return;
    if (bet?.status === "placed") onAction({ action: game.round.phase === "COUNTDOWN" ? "cancel" : "cashout" }, bet.id);
    else onAction({ action: "bet", roundId: game.round.id, slot, amount: Number(amount), autoCashout: autoOpen ? Number(auto) || 0 : 0 });
  };
  return <form aria-label={`Dau ${slot}`} onSubmit={submit} className="relative rounded-2xl border border-white/10 bg-[#1b1c22] p-3.5 sm:p-4">
    {slot === 2 && <button type="button" aria-label={collapsed ? "Expand second bet panel" : "Minimize second bet panel"} onClick={() => setCollapsed(!collapsed)} className="absolute right-3 top-3 flex size-6 items-center justify-center rounded-full bg-[#2a2d36] text-slate-300">{collapsed ? <Plus className="size-3" /> : <Minus className="size-3" />}</button>}
    {collapsed ? <p className="text-xs text-slate-400">Bet Panel 2</p> : <>
      <div className="mb-3 flex justify-center"><div className="inline-flex rounded-full border border-white/5 bg-[#111216] p-0.5"><button type="button" disabled={locked} onClick={() => { setAutoOpen(false); setAuto("2"); }} className={`rounded-full px-6 py-1 text-xs font-semibold ${!autoOpen ? "bg-[#2c2f39] text-white" : "text-slate-400"}`}>Bet</button><button type="button" disabled={locked} onClick={() => setAutoOpen(true)} className={`rounded-full px-6 py-1 text-xs font-semibold ${autoOpen ? "bg-[#2c2f39] text-white" : "text-slate-400"}`}>Auto</button></div></div>
      <div className="grid grid-cols-[1fr_1.15fr] gap-3">
        <div className="space-y-2">
          <div className="flex items-center rounded-full border border-white/10 bg-[#0e0f13] px-2 py-1"><button type="button" disabled={locked} aria-label={`Decrease bet ${slot}`} onClick={() => setAmount(String(Math.max(500, Number(amount) - 500)))} className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#252832]"><Minus className="size-3" /></button><input aria-label={`Kiasi (TZS) ${slot}`} id={`stake-${slot}`} type="number" min={500} max={1000000} step="0.01" required value={amount} disabled={locked} onChange={(event) => setAmount(event.target.value)} className="w-full min-w-0 bg-transparent px-1 text-center text-sm font-bold outline-none" /><button type="button" disabled={locked} aria-label={`Increase bet ${slot}`} onClick={() => setAmount(String(Math.min(1000000, Number(amount) + 500)))} className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#252832]"><Plus className="size-3" /></button></div>
          <div className="grid grid-cols-3 gap-1">{[5000,10000,20000].map((value) => <button key={value} type="button" disabled={locked} onClick={() => setAmount(String(value))} className={`rounded-full border py-1 text-[11px] font-semibold ${Number(amount) === value ? "border-white/25 bg-[#2c2f39] text-white" : "border-white/5 bg-[#121318] text-slate-400"}`}>{value.toLocaleString("en-US")}</button>)}</div>
          <div className="grid grid-cols-2 gap-1">{[500,1000].map((value) => <button key={value} type="button" disabled={locked} onClick={() => setAmount(String(value))} className={`rounded-full border py-1 text-[11px] font-semibold ${Number(amount) === value ? "border-white/25 bg-[#2c2f39] text-white" : "border-white/5 bg-[#121318] text-slate-400"}`}>{value.toLocaleString("en-US", { minimumFractionDigits: 2 })}</button>)}</div>
        </div>
        <button disabled={unavailable || Boolean(bet && bet.status !== "placed") || (Boolean(game.account) && game.round.phase !== "COUNTDOWN" && !bet) || (bet?.status === "placed" && game.round.phase === "CRASHED")} className={`rounded-2xl border px-3 py-3 text-center font-extrabold disabled:opacity-40 ${bet?.status === "placed" ? game.round.phase === "COUNTDOWN" ? "border-white/20 bg-gradient-to-b from-[#e11d48] to-[#be123c] text-white" : "border-amber-200/40 bg-gradient-to-b from-amber-500 to-amber-600 text-white" : "border-green-200/30 bg-gradient-to-b from-[#34c724] to-[#239916] text-white"}`}>
          {label}<span className="mt-1 block text-xs font-bold">{formatMoney(bet?.status === "cashed_out" ? bet.payout : bet?.status === "placed" && game.round.phase === "FLYING" ? Math.floor(bet.amount * game.round.multiplier * 100) / 100 : bet?.amount ?? Number(amount))}</span>
        </button>
      </div>
      {autoOpen && <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3"><label htmlFor={`auto-${slot}`} className="text-xs text-slate-400">Auto Cash Out</label><input id={`auto-${slot}`} type="number" min={1.1} max={19.99} step="0.01" value={auto} disabled={locked} onChange={(event) => setAuto(event.target.value)} placeholder="2.00" className="w-24 rounded-full border border-white/15 bg-[#0e0f13] px-3 py-1 text-center text-xs" /></div>}
      {bet && <p role="status" className="mt-3 text-xs text-slate-300">{bet.status === "cashed_out" ? `Umeshinda ${formatMoney(bet.payout)} (${bet.cashout_multiplier}x)` : bet.status === "lost" ? "Dau limepotea." : "Dau limehifadhiwa kwenye database."}</p>}
    </>}
  </form>;
}
