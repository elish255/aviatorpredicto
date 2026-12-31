import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getPublicBets } from "@/lib/public-bets.functions";
import { formatMoney } from "@/lib/format";

export function PlayerBets({ roundId, top }: { roundId: number; top: boolean }) {
  const fetchBets = useServerFn(getPublicBets);
  const query = useQuery({ queryKey: ["public-bets", roundId], queryFn: () => fetchBets(), refetchInterval: 2000, retry: false });
  const bets = query.data?.roundId === roundId ? query.data.bets : [];
  const visible = top ? bets.filter((bet) => bet.status === "cashed_out").toSorted((a,b) => b.payout - a.payout) : bets;
  return <div aria-label="Wachezaji wa round" className="mt-4">
    <p className="mb-3 text-xs text-slate-400">Round #{roundId} · Dau halisi · Hadi 100 zinazoonyeshwa</p>
    {query.isPending ? <p role="status" className="text-sm text-slate-400">Inapakia wachezaji...</p> : query.error ? <p role="status" className="text-sm text-warning">Orodha ya wachezaji haipatikani kwa sasa.</p> : !visible.length ? <p className="text-sm text-slate-400">{top ? "Hakuna cashout zilizothibitishwa kwenye round hii bado." : "Hakuna dau kwenye round hii bado."}</p> : <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead className="text-slate-400"><tr><th className="py-2">User</th><th>Bet TZS</th><th>X</th><th className="text-right">Cash out TZS</th></tr></thead><tbody>{visible.map((bet) => <tr key={bet.label} className={`border-t border-white/5 ${bet.status === "cashed_out" ? "bg-green-500/10 text-green-400" : "text-slate-300"}`}><td className="py-3 font-bold">{bet.label}</td><td>{formatMoney(bet.amount)}</td><td>{bet.multiplier ? `${bet.multiplier.toFixed(2)}x` : "—"}</td><td className="text-right">{bet.status === "cashed_out" ? formatMoney(bet.payout) : "—"}</td></tr>)}</tbody></table></div>}
  </div>;
}
