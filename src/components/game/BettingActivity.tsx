import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { GameState } from "@/lib/server-game";
import { formatMoney } from "@/lib/format";
import { PlayerBets } from "./PlayerBets";

export function BettingActivity({ state }: { state?: GameState }) {
  const [tab, setTab] = useState("All Bets");
  return <section id="my-bets" aria-label="Real-time betting activity" className="scroll-mt-4 space-y-3 rounded-2xl border border-white/10 bg-[#131418] p-3 sm:p-4">
    <div role="tablist" aria-label="Bet history" className="grid grid-cols-3 rounded-full border border-white/5 bg-[#0b0c10] p-0.5">{["All Bets", "My Bets", "Top"].map((name) => <button type="button" key={name} role="tab" aria-selected={tab === name} onClick={() => setTab(name)} className={`rounded-full px-3 py-1.5 text-xs font-extrabold ${tab === name ? name === "Top" ? "bg-[#2c2412] text-amber-300" : "bg-[#252832] text-white" : "text-slate-400"}`}>{name}</button>)}</div>
    {tab !== "My Bets" ? <PlayerBets {...(state ? { round: state.round, roundId: state.round.id } : {})} top={tab === "Top"} /> : <div>
      {!state?.account ? <p className="py-6 text-center text-xs text-slate-400"><Link to="/register" className="font-bold text-primary">Jisajili</Link> au <Link to="/login" className="font-bold text-primary">Ingia</Link> kuona dau zako.</p> : !state.bets.length ? <p className="py-6 text-center text-xs text-slate-400">You have not placed any bets yet. Place a bet during the countdown to start!</p> : <div className="max-h-72 overflow-auto"><table className="w-full text-left text-[10px] sm:text-xs"><thead className="text-slate-400"><tr><th>Round</th><th className="text-right">Bet TZS</th><th className="text-center">X</th><th className="text-right">Cash-out</th><th className="text-right">Status</th></tr></thead><tbody>{state.bets.slice(0, 30).map((bet) => <tr key={bet.id} className={`border-b border-white/5 ${bet.status === "cashed_out" ? "bg-[#102618] text-success" : bet.status === "lost" ? "bg-[#231216]" : "bg-[#181a20]"}`}><td className="py-3">#{bet.round_id}</td><td className="text-right">{formatMoney(bet.amount)}</td><td className="text-center">{bet.cashout_multiplier ? `${bet.cashout_multiplier.toFixed(2)}x` : "—"}</td><td className="text-right">{formatMoney(bet.payout)}</td><td className="text-right">{bet.status}</td></tr>)}</tbody></table></div>}
    </div>}
  </section>;
}
