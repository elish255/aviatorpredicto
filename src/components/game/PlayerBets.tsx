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
      <div className="flex items-center gap-2"><span className="font-extrabold tracking-wide">ALL BETS</span><span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-300">Live Bets</span></div>
      <span className="rounded-full bg-secondary px-3 py-1.5 text-secondary-foreground">Live: {live.length} dau · {formatMoney(total)}</span>
    </div>
    <div className="mb-3 flex items-baseline gap-2"><strong className="text-2xl font-extrabold tabular-nums">{live.length.toLocaleString("en-US")}</strong><span className="text-xs text-muted-foreground">{cashedOut}/{live.length} cashed out</span></div>
    <p className="mb-3 text-xs text-muted-foreground">Round #{roundId}</p>
    {query.isPending && <p role="status" className="mb-3 text-sm text-muted-foreground">Inapakia dau za raundi hii...</p>}
    {query.error && <p role="status" className="mb-3 text-sm text-warning">Dau za umma hazipatikani kwa sasa.</p>}
    {!query.isPending && !query.error && !visible.length && <p className="mb-3 text-sm text-muted-foreground">Hakuna dau zinazoonekana kwenye raundi hii.</p>}
    {visible.length > 0 && <div className="max-h-[420px] overflow-auto"><table className="w-full table-fixed border-separate border-spacing-y-1 text-left text-[10px] sm:text-xs">
      <thead className="text-slate-400"><tr><th scope="col" className="w-[32%] px-2 pb-1 font-semibold">User</th><th scope="col" className="w-[25%] pb-1 text-right font-semibold">Bet TZS</th><th scope="col" className="w-[14%] pb-1 text-center font-semibold">X</th><th scope="col" className="w-[29%] px-2 pb-1 text-right font-semibold">Cash out TZS</th></tr></thead>
      <tbody>{visible.map((bet, index) => {
        const paid = bet.status === "cashed_out";
        const lost = bet.status === "lost";
        const label = maskPlayerLabel(bet.label);
        const rowClass = paid ? "border-emerald-500/40 bg-[#102916]" : lost ? "border-rose-500/20 bg-[#211216] opacity-80" : "border-white/5 bg-[#181A20]";
        return <tr key={`${bet.label}-${bet.amount}-${index}`} aria-label={`${label}: ${bet.status}`}>
          <td className={`rounded-l-xl border-y border-l px-2 py-2 ${rowClass}`}><div className="flex min-w-0 items-center gap-1.5"><span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center rounded-full bg-purple-600 text-[9px] font-bold text-white">{label.slice(0, 1).toUpperCase()}</span><span className="truncate font-semibold text-slate-200" title={label}>{label}</span><span className="sr-only">{bet.status}</span></div></td>
          <td className={`border-y py-2 text-right font-mono font-semibold tabular-nums text-slate-100 ${rowClass}`}>{formatMoney(bet.amount)}</td>
          <td className={`border-y py-2 text-center font-mono font-bold tabular-nums ${rowClass} ${paid ? (bet.multiplier ?? 0) >= 2 ? "text-purple-300" : "text-sky-400" : lost ? "text-rose-400" : "text-slate-600"}`}>{paid && bet.multiplier ? `${bet.multiplier.toFixed(2)}x` : "—"}</td>
          <td className={`rounded-r-xl border-y border-r px-2 py-2 text-right font-mono font-bold tabular-nums ${rowClass} ${paid ? "text-emerald-400" : "text-slate-600"}`}>{paid ? formatMoney(bet.payout) : "—"}</td>
        </tr>;
      })}</tbody>
    </table></div>}

  </div>;
}
