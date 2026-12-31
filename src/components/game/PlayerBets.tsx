import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getPublicBets } from "@/lib/public-bets.functions";
import { formatMoney } from "@/lib/format";
import { maskPlayerLabel } from "@/lib/mask-player-label";
import { demoBets } from "@/lib/demo-bets";
import type { GameState } from "@/lib/server-game";

export function PlayerBets({ roundId, top, round }: { roundId: number; top: boolean; round?: GameState["round"] }) {
  const fetchBets = useServerFn(getPublicBets);
  const query = useQuery({ queryKey: ["public-bets", roundId], queryFn: () => fetchBets(), refetchInterval: 2000, retry: false });
  const live = query.data?.roundId === roundId && !query.error ? query.data.bets : [];
  const demo = demoBets(round ?? { id: roundId, phase: "COUNTDOWN", multiplier: 1, countdown: 5 });
  const liveRows = live.map((bet) => ({ ...bet, source: "Live" }));
  const rows = [...liveRows, ...demo];
  const visible = top ? rows.filter((bet) => bet.status === "cashed_out").toSorted((a,b) => b.payout - a.payout) : rows;
  const liveAmount = live.reduce((sum, bet) => sum + bet.amount, 0);
  const demoAmount = demo.reduce((sum, bet) => sum + bet.amount, 0);
  return <div aria-label="Wachezaji wa round" className="mt-4">
    <div className="mb-3 grid grid-cols-2 gap-2 text-xs">
      <p className="rounded-lg bg-green-500/10 p-2 text-green-400">Live: {live.length} dau · {formatMoney(liveAmount)}</p>
      <p className="rounded-lg bg-amber-500/10 p-2 text-amber-300">Demo: {demo.length} mifano · {formatMoney(demoAmount)}</p>
    </div>
    <p className="mb-3 text-xs text-slate-400">Round #{roundId} · Demo ni mifano ya kuonyesha tu, si watu au pesa halisi. Jumla za Demo na Live ni tofauti.</p>
    {query.isPending && <p role="status" className="mb-3 text-sm text-slate-400">Inapakia wachezaji wa Live...</p>}
    {query.error && <p role="status" className="mb-3 text-sm text-warning">Orodha ya Live haipatikani kwa sasa; Demo si mbadala wa dau halisi.</p>}
    {!query.isPending && !query.error && !live.length && <p className="mb-3 text-xs text-slate-400">Hakuna dau za Live kwenye round hii bado.</p>}
    {!visible.length ? <p className="text-sm text-slate-400">Hakuna cashout kwenye round hii bado.</p> : <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead className="text-slate-400"><tr><th className="py-2">User</th><th>Aina</th><th>Bet TZS</th><th>X</th><th className="text-right">Cash out TZS</th></tr></thead><tbody>{visible.map((bet) => <tr key={`${bet.source}-${bet.label}`} className={`border-t border-white/5 ${bet.status === "cashed_out" ? "bg-green-500/10 text-green-400" : "text-slate-300"}`}><td className="py-3 font-bold">{maskPlayerLabel(bet.label)}</td><td><span className={`rounded px-1.5 py-0.5 text-[10px] ${bet.source === "Live" ? "bg-green-500/15 text-green-400" : "bg-amber-500/15 text-amber-300"}`}>{bet.source}</span></td><td>{formatMoney(bet.amount)}</td><td>{bet.multiplier ? `${bet.multiplier.toFixed(2)}x` : "—"}</td><td className="text-right">{bet.status === "cashed_out" ? formatMoney(bet.payout) : "—"}</td></tr>)}</tbody></table></div>}
  </div>;
}
