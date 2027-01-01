import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { formatMoney } from "@/lib/format";
import { maskPlayerLabel } from "@/lib/mask-player-label";
import { getPublicBets } from "@/lib/public-bets.functions";
import type { GameState } from "@/lib/server-game";

export function PlayerBets({ roundId, top }: { roundId: number; top: boolean; round?: GameState["round"] }) {
  const fetchBets = useServerFn(getPublicBets);
  const query = useQuery({ queryKey: ["public-bets", roundId], queryFn: () => fetchBets(), refetchInterval: 2_000, retry: false });
  const live = query.data?.roundId === roundId && !query.error ? query.data.bets : [];
  const visible = top ? live.filter((bet) => bet.status === "cashed_out").toSorted((a, b) => b.payout - a.payout) : live;
  const total = live.reduce((sum, bet) => sum + bet.amount, 0);

  const cashedOut = live.filter((bet) => bet.status === "cashed_out").length;

  return <div aria-label="Wachezaji wa round" className="mt-4">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
      <div className="flex items-center gap-2"><span className="font-extrabold tracking-wide">ALL BETS</span><span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-300">Live Preview</span></div>
      <span className="rounded-full bg-secondary px-3 py-1.5 text-secondary-foreground">Live: {live.length} dau · {formatMoney(total)}</span>
    </div>
    <div className="mb-3 flex items-baseline gap-2"><strong className="text-2xl font-extrabold tabular-nums">{live.length.toLocaleString("en-US")}</strong><span className="text-xs text-muted-foreground">{cashedOut}/{live.length} cashed out</span></div>
    <p className="mb-3 text-xs text-muted-foreground">Round #{roundId}</p>
    {query.isPending && <p role="status" className="mb-3 text-sm text-muted-foreground">Inapakia dau za raundi hii...</p>}
    {query.error && <p role="status" className="mb-3 text-sm text-warning">Dau za umma hazipatikani kwa sasa.</p>}
    {!query.isPending && !query.error && !visible.length && <p className="mb-3 text-sm text-muted-foreground">Hakuna dau zinazoonekana kwenye raundi hii.</p>}
    {visible.length > 0 && <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead className="text-muted-foreground"><tr><th scope="col" className="py-2">Mchezaji</th><th scope="col">Hali</th><th scope="col">Dau TZS</th><th scope="col">X</th><th scope="col" className="text-right">Malipo TZS</th></tr></thead><tbody>{visible.map((bet) => <tr key={`${bet.label}-${bet.amount}-${bet.status}`} className="border-t border-border"><td className="py-3 font-bold">{maskPlayerLabel(bet.label)}</td><td>{bet.status}</td><td>{formatMoney(bet.amount)}</td><td>{bet.multiplier ? `${bet.multiplier.toFixed(2)}x` : "—"}</td><td className="text-right">{bet.status === "cashed_out" ? formatMoney(bet.payout) : "—"}</td></tr>)}</tbody></table></div>}
  </div>;
}
